// 만년필 획: 펜촉이 비스듬한 납작한 모양이라 긋는 방향에 따라 굵기가 달라지고,
// 누를수록 펜촉이 벌어져 굵어진다.
import type { Point } from '../tools/types';

/** 펜촉 날의 기울기. 화면 좌표(아래가 +)에서 오른쪽 위로 35도 */
const NIB = (-35 * Math.PI) / 180;
/** 방향을 읽을 때 앞뒤로 보는 거리. 짧으면 손떨림에 굵기가 출렁인다. */
const REACH = 6;

/** 방향(라디안)에 따른 굵기 배수. 날을 따라 그으면 가장 가늘고, 날을 가로지르면 가장 굵다. */
export const nibWidth = (direction: number) => 0.3 + 0.85 * Math.abs(Math.sin(direction - NIB));

/** 눌린 힘(0~1)에 따른 굵기 배수. 평소 글씨의 약한 힘에서도 차이가 나게 한다. */
export const pressWidth = (pressure: number) => 0.2 + 1.1 * Math.pow(Math.max(0, Math.min(1, pressure)), 0.8);

/** 각 점의 필압 자리에 굵기를 담아 돌려준다. */
export function nibPoints(points: Point[]): Point[] {
  let width = 0;
  return points.map(([x, y, pressure], i): Point => {
    let back = i;
    while (back > 0 && Math.hypot(x - points[back][0], y - points[back][1]) < REACH) back--;
    let next = i;
    while (next < points.length - 1 && Math.hypot(points[next][0] - x, points[next][1] - y) < REACH) next++;
    const dx = points[next][0] - points[back][0];
    const dy = points[next][1] - points[back][1];
    // 점 하나만 찍은 곳은 방향이 없다.
    const nib = Math.hypot(dx, dy) < 1 ? 1 : nibWidth(Math.atan2(dy, dx));
    const wanted = pressWidth(pressure) * nib;
    width = i ? width * 0.6 + wanted * 0.4 : wanted;
    return [x, y, width * 0.7];
  });
}
