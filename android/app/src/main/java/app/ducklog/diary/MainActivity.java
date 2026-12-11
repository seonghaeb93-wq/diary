package app.ducklog.diary;

import android.os.Bundle;
import android.view.MotionEvent;
import android.webkit.JavascriptInterface;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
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

    /** 웹 화면의 단추가 아래쪽 바(홈·뒤로 가기)를 숨기거나 보이게 한다. 숨겨도 아래에서 쓸어올리면 잠깐 나온다. */
    private class Bars {
        @JavascriptInterface
        public void setHidden(final boolean hidden) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
                    bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                    if (hidden) bars.hide(WindowInsetsCompat.Type.navigationBars());
                    else bars.show(WindowInsetsCompat.Type.navigationBars());
                }
            });
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getBridge().getWebView().addJavascriptInterface(new Bars(), "DuckBars");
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
