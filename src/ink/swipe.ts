// 달 넘기기 방향: 왼쪽으로 밀면(오른쪽 쪽을 당겨 오면) 다음 달. 반대로 바꾸려면 1
const DIRECTION = -1;

/** 끌 수 있는 거리. 넘어갈 달이 없는 쪽으로는 움직이지 않는다. */
export function swipeOffset(dx: number, canNext: boolean, canPrevious: boolean): number {
  const step = Math.sign(dx) * DIRECTION;
  return (step > 0 && canNext) || (step < 0 && canPrevious) ? dx : 0;
}

/** 손을 뗐을 때 넘어갈 방향. 충분히 당기지 않았으면 0 */
export function swipeStep(offset: number, pageWidth: number): number {
  return Math.abs(offset) >= Math.min(140, pageWidth * 0.15) ? Math.sign(offset) * DIRECTION : 0;
}
