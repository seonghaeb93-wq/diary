// 설치한 앱(홈 화면)으로 열었는지. 브라우저로 보는 중이면 false.
export const isApp =
  typeof window !== 'undefined' &&
  (!!window.matchMedia?.('(display-mode: standalone), (display-mode: minimal-ui)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
