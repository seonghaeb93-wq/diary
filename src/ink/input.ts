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

/**
 * 펜이 화면에 닿지 않은 상태의 신호에서 버튼 눌림을 읽는다.
 * 일부 갤럭시 기기는 떠 있을 때만 버튼을 알려 주며, 값이 1로 오기도 한다.
 */
export function hoverBarrel({ pointerType, buttons, pressure }: PenSignal): boolean {
  return pointerType === 'pen' && pressure === 0 && buttons !== 0;
}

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
