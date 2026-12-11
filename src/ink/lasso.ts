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

export type Grip = 'rotate' | 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

/** 잡는 쪽이 네모의 어느 편인지. 왼·위 -1, 가운데 0, 오른·아래 1 */
const SIDES: Record<Exclude<Grip, 'rotate'>, [number, number]> = { nw: [-1, -1], n: [0, -1], ne: [1, -1], e: [1, 0], se: [1, 1], s: [0, 1], sw: [-1, 1], w: [-1, 0] };

/** 고른 표시의 네모. 손잡이가 겹치지 않게 아주 작은 것은 넓힌다. unit은 화면 1px의 페이지 좌표 */
export function frameOf(box: Box, unit: number): Box {
  const x = Math.max(8 * unit, (44 * unit - (box.right - box.left)) / 2);
  const y = Math.max(8 * unit, (44 * unit - (box.bottom - box.top)) / 2);
  return { left: box.left - x, top: box.top - y, right: box.right + x, bottom: box.bottom + y };
}

export function gripsOf(frame: Box, unit: number): [Grip, number, number][] {
  const [cx, cy] = [(frame.left + frame.right) / 2, (frame.top + frame.bottom) / 2];
  const [rx, ry] = [(frame.right - frame.left) / 2, (frame.bottom - frame.top) / 2];
  return [['rotate', cx, frame.top - 24 * unit], ...Object.entries(SIDES).map(([grip, [sx, sy]]): [Grip, number, number] => [grip as Grip, cx + sx * rx, cy + sy * ry])];
}

export interface Change {
  map(x: number, y: number): [number, number];
  /** 획 굵기에 곱한다 */
  grow: number;
  /** 돌린 각(도). 표시를 함께 돌린다. */
  turn: number;
}

/** 손잡이를 from에서 to로 끌었을 때의 변형 */
export function pull(box: Box, grip: Grip, from: Point, to: Point): Change {
  if (grip === 'rotate') {
    const [cx, cy] = [(box.left + box.right) / 2, (box.top + box.bottom) / 2];
    let turn = ((Math.atan2(to[1] - cy, to[0] - cx) - Math.atan2(from[1] - cy, from[0] - cx)) * 180) / Math.PI;
    turn = ((turn + 540) % 360) - 180;
    const square = Math.round(turn / 90) * 90;
    if (Math.abs(turn - square) < 4) turn = square;
    const [cos, sin] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
    return { grow: 1, turn, map: (x, y) => [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos] };
  }
  const [gx, gy] = SIDES[grip];
  const [w, h] = [Math.max(1, box.right - box.left), Math.max(1, box.bottom - box.top)];
  // 잡은 곳의 반대편은 제자리에 둔다.
  const [ax, ay] = [gx > 0 ? box.left : box.right, gy > 0 ? box.top : box.bottom];
  const [dx, dy] = [(to[0] - from[0]) * gx, (to[1] - from[1]) * gy];
  let sx = gx ? (w + dx) / w : 1;
  let sy = gy ? (h + dy) / h : 1;
  // 모서리는 가로세로를 같은 비율로
  if (gx && gy) sx = sy = ((w + dx) * w + (h + dy) * h) / (w * w + h * h);
  [sx, sy] = [Math.max(0.1, sx), Math.max(0.1, sy)];
  return { grow: Math.sqrt(sx * sy), turn: 0, map: (x, y) => [ax + (x - ax) * sx, ay + (y - ay) * sy] };
}

/** 고른 획만 변형한 목록 */
export function reshapeStrokes(items: Item[], ids: string[], { map, grow }: Change): Item[] {
  return items.map((item) =>
    item.type === 'stroke' && ids.includes(item.id) ? { ...item, size: item.size * grow, points: item.points.map(([x, y, p]): Point => [...map(x, y), p]) } : item,
  );
}

/** 고른 획만 */
export const strokesOf = chosen;
