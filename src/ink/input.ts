// 펜과 손가락이 같이 쓰는 상태: 손바닥 무시, S펜 버튼, 확대 제스처

export interface PenSignal {
  pointerType: string;
  button: number;
  buttons: number;
  pressure: number;
}

/** 이 이벤트 자체가 S펜 버튼(또는 지우개 끝)을 알려 주는가 */
export function hasBarrel({ pointerType, button, buttons }: PenSignal): boolean {
  if (pointerType !== 'pen') return false;
  return button === 2 || button === 5 || (buttons & (2 | 32)) !== 0;
}

/** 아이패드(사파리는 Macintosh라고 알린다)·아이폰·맥. S펜 버튼이 없는 기기다. */
export const isApple = (userAgent: string = navigator.userAgent) => /Macintosh|iPad|iPhone|iPod/.test(userAgent);

let lastPen = -Infinity;
let lastGesture = -Infinity;

export const markPen = () => {
  lastPen = performance.now();
};
/** 펜이 막 닿았거나 떠 있으면 손가락 접촉은 손바닥일 수 있다 */
export const penRecent = () => performance.now() - lastPen < 600;
export const markGesture = () => {
  lastGesture = performance.now();
};
/** 확대·이동 직후의 손 떼기는 날짜 누르기가 아니다 */
export const gestureRecent = () => performance.now() - lastGesture < 300;

let grabbing = false;
/** 꾸미기를 붙이거나 끄는 동안에는 화면 넘기기·이동을 하지 않는다 */
export const setGrabbing = (on: boolean) => {
  grabbing = on;
};
export const isGrabbing = () => grabbing;
