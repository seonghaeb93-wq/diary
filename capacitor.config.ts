import type { CapacitorConfig } from '@capacitor/cli';

// 안드로이드 앱(APK) 설정. 만들어 둔 사이트(dist)를 앱 안에 담는다.
const config: CapacitorConfig = {
  appId: 'app.ducklog.diary',
  appName: 'DUCKLOG',
  webDir: 'dist',
  android: {
    // 앱이 아닌 곳의 주소로는 나가지 않는다.
    allowMixedContent: false,
  },
};

export default config;
