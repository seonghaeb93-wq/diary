import type { Item, Point, StrokeItem } from '../tools/types';

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** 점이 둘러친 선 안에 있는지(홀짝 규칙) */
function within([x, y]: Point, loop: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [ax, ay] = loop[i];
    const [bx, by] = loop[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** 곧은 선처럼 점이 드문 획도 길이대로 판단할 수 있게 사이를 채운다 */
const dense = (points: Point[]) =>
  points.flatMap((point, i): Point[] => {
    const next = points[i + 1];
    if (!next) return [point];
    const steps = Math.max(1, Math.ceil(Math.hypot(next[0] - point[0], next[1] - point[1]) / 6));
    return Array.from({ length: steps }, (_, s): Point => [point[0] + ((next[0] - point[0]) * s) / steps, point[1] + ((next[1] - point[1]) * s) / steps, point[2]]);
  });

/** 절반 넘게 안에 든 획의 id */
export function pickInside(items: Item[], loop: Point[]): string[] {
  if (loop.length < 3) return [];
  return items.flatMap((item) => {
    if (item.type !== 'stroke') return [];
    const points = dense(item.points);
    return points.filter((point) => within(point, loop)).length * 2 > points.length ? [item.id] : [];
  });
}

const chosen = (items: Item[], ids: string[]) => items.filter((item): item is StrokeItem => item.type === 'stroke' && ids.includes(item.id));

/** 고른 획을 감싸는 네모. 고른 것이 남아 있지 않으면 null */
export function boundsOf(items: Item[], ids: string[]): Box | null {
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const stroke of chosen(items, ids)) {
    const half = stroke.size / 2;
    for (const [x, y] of stroke.points) {
      box.left = Math.min(box.left, x - half);
      box.top = Math.min(box.top, y - half);
      box.right = Math.max(box.right, x + half);
      box.bottom = Math.max(box.bottom, y + half);
    }
  }
  return box.left <= box.right ? box : null;
}

/** 고른 획만 옮긴 목록 */
export function shiftStrokes(items: Item[], ids: string[], dx: number, dy: number): Item[] {
  return items.map((item) =>
    item.type === 'stroke' && ids.includes(item.id) ? { ...item, points: item.points.map(([x, y, p]): Point => [x + dx, y + dy, p]) } : item,
  );
}
