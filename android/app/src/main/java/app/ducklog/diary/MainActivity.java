package app.ducklog.diary;

import android.graphics.Bitmap;
import android.os.Handler;
import android.os.Looper;
import android.view.PixelCopy;
import android.view.View;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import android.view.MotionEvent;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;

/**
 * S펜 버튼을 누른 채 그으면 화면 엔진은 필기 신호를 주지 않고 글자를 선택한다.
 * 그래서 버튼이 눌린 채 시작한 필기는 "지우개 끝으로 그은 필기"로 바꿔 엔진에 넘긴다.
 * 웹 쪽은 지우개 끝 신호(button 5)를 S펜 버튼과 같게 읽는다.
 */
public class MainActivity extends BridgeActivity {
    private static final int BARREL = MotionEvent.BUTTON_STYLUS_PRIMARY | MotionEvent.BUTTON_STYLUS_SECONDARY;

    /** 지금 긋는 필기가 버튼을 누른 채 시작한 것인지. 끝날 때까지 바꾸지 않는다. */
    private boolean barrelStroke = false;

    /** 문서/DUCKLOG 폴더에 백업을 두 개(최신·바로 앞)만 두고 덮어쓴다. 저장 권한이 필요 없는 방식이다. */
    private class Files {
        private static final String DIR = "Documents/DUCKLOG/";
        private static final String LATEST = "DUCKLOG-backup.json";
        private static final String PREVIOUS = "DUCKLOG-backup-prev.json";

        private Uri collection() {
            return MediaStore.Files.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
        }

        /** 이 앱이 만든 같은 이름의 파일. 없으면 null */
        private Uri find(String name) {
            ContentResolver resolver = getContentResolver();
            try (Cursor cursor = resolver.query(collection(), new String[] {MediaStore.MediaColumns._ID}, MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " + MediaStore.MediaColumns.RELATIVE_PATH + "=?", new String[] {name, DIR}, null)) {
                if (cursor != null && cursor.moveToFirst()) return Uri.withAppendedPath(collection(), String.valueOf(cursor.getLong(0)));
            }
            return null;
        }

        private byte[] readBytes(String name) throws Exception {
            Uri uri = find(name);
            if (uri == null) return null;
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                if (in == null) return null;
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buffer = new byte[65536];
                int n;
                while ((n = in.read(buffer)) > 0) out.write(buffer, 0, n);
                return out.toByteArray();
            }
        }

        private void write(String name, byte[] data) throws Exception {
            Uri uri = find(name);
            if (uri == null) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                values.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                values.put(MediaStore.MediaColumns.RELATIVE_PATH, DIR);
                uri = getContentResolver().insert(collection(), values);
            }
            if (uri == null) throw new Exception("파일을 만들지 못했습니다.");
            try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                if (out == null) throw new Exception("파일을 열지 못했습니다.");
                out.write(data);
            }
        }

        @JavascriptInterface
        public String save(String text) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return "이 안드로이드 버전에서는 폴더 백업을 지원하지 않습니다.";
            try {
                byte[] before = readBytes(LATEST);
                if (before != null && before.length > 0) write(PREVIOUS, before);
                write(LATEST, text.getBytes(StandardCharsets.UTF_8));
                return "";
            } catch (Exception e) {
                return "백업을 저장하지 못했습니다. " + e.getMessage();
            }
        }

        /** 문서/DUCKLOG에 파일 하나를 저장한다. 잘 됐으면 빈 글, 아니면 까닭 */
        @JavascriptInterface
        public String keep(String name, String text) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return "이 안드로이드 버전에서는 파일 저장을 지원하지 않습니다.";
            try {
                write(name, text.getBytes(StandardCharsets.UTF_8));
                return "";
            } catch (Exception e) {
                return "파일을 저장하지 못했습니다. " + e.getMessage();
            }
        }

        /** 보낼 파일을 문서/DUCKLOG에 두고(덮어쓴다) 다른 앱으로 보내는 공유 창을 연다 */
        @JavascriptInterface
        public String share(String name, String text) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return "이 안드로이드 버전에서는 공유를 지원하지 않습니다.";
            try {
                write(name, text.getBytes(StandardCharsets.UTF_8));
                final Uri uri = find(name);
                if (uri == null) return "보낼 파일을 찾지 못했습니다.";
                final Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("application/json");
                send.putExtra(Intent.EXTRA_STREAM, uri);
                send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        startActivity(Intent.createChooser(send, "교환일기 보내기"));
                    }
                });
                return "";
            } catch (Exception e) {
                return "보내지 못했습니다. " + e.getMessage();
            }
        }

        /** 스포이드가 읽을 화면. 고르기를 시작할 때 한 번 찍는다 */
        private volatile Bitmap shot;
        private final int[] origin = new int[2];

        /** 지금 화면에 보이는 그대로를 찍어 둔다 */
        @JavascriptInterface
        public boolean freeze() {
            shot = null;
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false;
            View root = getWindow().getDecorView();
            if (root.getWidth() <= 0 || root.getHeight() <= 0) return false;
            getBridge().getWebView().getLocationInWindow(origin);
            Bitmap copy = Bitmap.createBitmap(root.getWidth(), root.getHeight(), Bitmap.Config.ARGB_8888);
            final CountDownLatch done = new CountDownLatch(1);
            final int[] result = {-1};
            try {
                PixelCopy.request(getWindow(), copy, new PixelCopy.OnPixelCopyFinishedListener() {
                    @Override
                    public void onPixelCopyFinished(int code) {
                        result[0] = code;
                        done.countDown();
                    }
                }, new Handler(Looper.getMainLooper()));
                if (!done.await(500, TimeUnit.MILLISECONDS) || result[0] != PixelCopy.SUCCESS) return false;
            } catch (Exception e) {
                return false;
            }
            shot = copy;
            return true;
        }

        /** 찍어 둔 화면의 색 "#rrggbb". x, y는 화면 엔진 안의 실제 픽셀 */
        @JavascriptInterface
        public String pixel(float x, float y) {
            Bitmap image = shot;
            if (image == null) return "";
            int px = origin[0] + Math.round(x);
            int py = origin[1] + Math.round(y);
            if (px < 0 || py < 0 || px >= image.getWidth() || py >= image.getHeight()) return "";
            return String.format("#%06x", image.getPixel(px, py) & 0xffffff);
        }

        /** 날짜 고르기처럼 안드로이드가 띄우는 창도 앱의 밝음·다크 설정을 따르게 한다 */
        @JavascriptInterface
        public void night(final boolean dark) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    getDelegate().setLocalNightMode(dark ? AppCompatDelegate.MODE_NIGHT_YES : AppCompatDelegate.MODE_NIGHT_NO);
                    // 위쪽 표시줄의 글씨도 바탕에 맞춘다(밝은 바탕에는 어두운 글씨).
                    WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).setAppearanceLightStatusBars(!dark);
                }
            });
        }

        @JavascriptInterface
        public String read(String which) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return "";
            try {
                byte[] data = readBytes("previous".equals(which) ? PREVIOUS : LATEST);
                return data == null ? "" : new String(data, StandardCharsets.UTF_8);
            } catch (Exception e) {
                return "";
            }
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getBridge().getWebView().addJavascriptInterface(new Files(), "DuckFiles");
        keepStill();
    }

    /**
     * 위·옆 여백만 비우고 아래는 늘 끝까지 쓴다. 자판이 뜨면 아래 단추 줄이 함께 나오는데,
     * 그만큼 화면을 줄이면 노트가 밀려 올라간다. 자판 정보는 화면 엔진에 넘기지 않는다.
     */
    private void keepStill() {
        ViewCompat.setOnApplyWindowInsetsListener(getWindow().getDecorView(), (view, insets) -> {
            int top = WindowInsetsCompat.Type.statusBars() | WindowInsetsCompat.Type.displayCutout();
            Insets edge = insets.getInsets(top);
            view.setPadding(edge.left, edge.top, edge.right, edge.bottom);
            return new WindowInsetsCompat.Builder(insets)
                .setInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout(), Insets.NONE)
                .setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE)
                .setVisible(WindowInsetsCompat.Type.ime(), false)
                .build();
        });
        ViewCompat.requestApplyInsets(getWindow().getDecorView());
    }

    /** 아래쪽 바(홈·뒤로 가기)는 늘 숨겨 둔다. 화면 아래에서 쓸어올리면 잠깐 나온다. */
    private void hideBottomBar() {
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.navigationBars());
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        // 다른 앱에 갔다 오거나 바가 잠깐 나왔다 들어간 뒤에도 다시 숨긴다.
        if (hasFocus) hideBottomBar();
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent ev) {
        if (ev.getPointerCount() >= 1 && ev.getToolType(0) == MotionEvent.TOOL_TYPE_STYLUS) {
            int action = ev.getActionMasked();
            if (action == MotionEvent.ACTION_DOWN) barrelStroke = (ev.getButtonState() & BARREL) != 0;
            if (barrelStroke) {
                MotionEvent changed = asEraser(ev);
                boolean handled = super.dispatchTouchEvent(changed);
                changed.recycle();
                if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) barrelStroke = false;
                return handled;
            }
        }
        return super.dispatchTouchEvent(ev);
    }

    /** 같은 움직임을 도구 종류만 지우개 끝으로, 버튼 상태는 없는 것으로 바꾼 복사본 */
    private static MotionEvent asEraser(MotionEvent ev) {
        int count = ev.getPointerCount();
        MotionEvent.PointerProperties[] props = new MotionEvent.PointerProperties[count];
        MotionEvent.PointerCoords[] coords = new MotionEvent.PointerCoords[count];
        int history = ev.getHistorySize();
        for (int i = 0; i < count; i++) {
            props[i] = new MotionEvent.PointerProperties();
            ev.getPointerProperties(i, props[i]);
            if (props[i].toolType == MotionEvent.TOOL_TYPE_STYLUS) props[i].toolType = MotionEvent.TOOL_TYPE_ERASER;
            coords[i] = new MotionEvent.PointerCoords();
            // 가장 오래된 점부터 시작해 하나씩 이어 붙인다.
            if (history > 0) ev.getHistoricalPointerCoords(i, 0, coords[i]);
            else ev.getPointerCoords(i, coords[i]);
        }
        long firstTime = history > 0 ? ev.getHistoricalEventTime(0) : ev.getEventTime();
        MotionEvent out = MotionEvent.obtain(ev.getDownTime(), firstTime, ev.getAction(), count, props, coords, ev.getMetaState(), 0, ev.getXPrecision(), ev.getYPrecision(), ev.getDeviceId(), ev.getEdgeFlags(), ev.getSource(), ev.getFlags());
        for (int h = 1; h <= history; h++) {
            for (int i = 0; i < count; i++) {
                if (h < history) ev.getHistoricalPointerCoords(i, h, coords[i]);
                else ev.getPointerCoords(i, coords[i]);
            }
            out.addBatch(h < history ? ev.getHistoricalEventTime(h) : ev.getEventTime(), coords, ev.getMetaState());
        }
        return out;
    }
}
