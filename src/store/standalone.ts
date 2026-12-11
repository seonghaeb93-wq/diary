import { Capacitor } from '@capacitor/core';

/** 안드로이드 앱(APK) 안에서 도는지 */
export const isNative = Capacitor.isNativePlatform();

// 설치한 앱(홈 화면)이나 안드로이드 앱으로 열었는지. 브라우저로 보는 중이면 false.
export const isApp =
  isNative ||
  (typeof window !== 'undefined' &&
    (!!window.matchMedia?.('(display-mode: standalone), (display-mode: minimal-ui)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true));
