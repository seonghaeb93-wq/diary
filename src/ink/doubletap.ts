// 펜으로 빠르게 두 번 톡톡 치면 되돌리기. 글씨의 점(:, ..)과 헷갈리지 않게 좁게 잡는다.

export interface Stroke {
  /** 화면 좌표의 시작점 */
  x: number;
  y: number;
  /** 대고 있던 시간(ms) */
  duration: number;
  /** 시작점에서 가장 멀리 간 거리(px) */
  travel: number;
  /** 댄 시각(ms) */
  time: number;
}

export const isTap = (stroke: Stroke) => stroke.duration < 200 && stroke.travel < 6;

/** 앞의 톡(first)을 뗀 직후, 거의 같은 자리를 다시 톡 쳤는가 */
export function isDoubleTap(first: Stroke, second: Stroke): boolean {
  const gap = second.time - (first.time + first.duration);
  return isTap(first) && isTap(second) && gap < 300 && Math.hypot(second.x - first.x, second.y - first.y) < 12;
}
