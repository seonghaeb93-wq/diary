import type { CapacitorConfig } from '@capacitor/cli';

// 안드로이드 앱(APK) 설정. 만들어 둔 사이트(dist)를 앱 안에 담는다.
const config: CapacitorConfig = {
  appId: 'app.ducklog.diary',
  appName: 'DUCKLOG',
  webDir: 'dist',
  plugins: {
    // 화면 여백은 MainActivity가 직접 맞춘다(자판이 뜰 때 아래 단추 줄만큼 화면이 줄지 않게).
    SystemBars: { insetsHandling: 'disable' },
  },
  android: {
    // 앱이 아닌 곳의 주소로는 나가지 않는다.
    allowMixedContent: false,
  },
};

export default config;
