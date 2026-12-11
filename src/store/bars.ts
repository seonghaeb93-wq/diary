import { isNative } from './standalone';

interface Bridge {
  setHidden(hidden: boolean): void;
}

/** 안드로이드 앱의 아래쪽 바(홈·뒤로 가기, 작업 표시줄)를 숨기거나 보인다. 앱이 아니면 아무 일도 없다. */
export function setBottomBarHidden(hidden: boolean) {
  if (!isNative) return;
  (window as unknown as { DuckBars?: Bridge }).DuckBars?.setHidden(hidden);
}
