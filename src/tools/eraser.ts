import { Eraser } from 'lucide-react';
import { NIB_SCALE, swellWidth } from '../ink/fountain';
import type { Item, Point, PointerTool, StrokeItem } from './types';

/** 점 p에서 선분 ab까지의 거리 */
function distance(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

const between = (from: Point, to: Point, t: number): Point => [
  from[0] + (to[0] - from[0]) * t,
  from[1] + (to[1] - from[1]) * t,
  from[2] + (to[2] - from[2]) * t,
];

/** 두 점 사이를 step 이하 간격으로 채운 점들(끝점 포함, 시작점 제외) */
const walk = (from: Point, to: Point, step: number): Point[] => {
  const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / step));
  return Array.from({ length: steps }, (_, i) => between(from, to, (i + 1) / steps));
};

/** 지우개가 from→to로 지나간 경로와 획이 닿았는지 */
function touches(item: StrokeItem, path: Point[], radius: number): boolean {
  return item.points.some((point, i) => {
    const next = item.points[i + 1] ?? point;
    const reach = radius + Math.max(halfWidth(item, point), halfWidth(item, next));
    return path.some((p) => distance(p, point, next) <= reach);
  });
}

// 빠르게 움직여도 사이를 건너뛰지 않도록 경로를 잘게 나눈다.
const sweep = (from: Point, to: Point, radius: number) => [from, ...walk(from, to, radius)];

/** 그 점에서의 대략적인 반 굵기. 꾹 눌러 부푼 부분은 보이는 만큼 넓게 닿는다. */
const halfWidth = (item: StrokeItem, point: Point) => item.size / 2 + (item.nib ? item.size * NIB_SCALE * swellWidth(point[2], item.nib) : 0);

/** 획 지우개: 닿은 획을 통째로 뺀 목록 */
export function erase(items: Item[], from: Point, to: Point, radius: number): Item[] {
  const path = sweep(from, to, radius);
  // 지우개는 필기만 지운다. 붙인 꾸미기는 골라서 지운다.
  return items.filter((item) => item.type !== 'stroke' || !touches(item, path, radius));
}

/** 부분 지우개: 닿은 곳만 지우고 남은 부분은 따로 떨어진 획이 된다 */
export function erasePartial(items: Item[], from: Point, to: Point, radius: number): Item[] {
  const path = sweep(from, to, radius);

  return items.flatMap((item) => {
    if (item.type !== 'stroke' || !touches(item, path, radius)) return [item];

    // 점 사이가 넓으면 지운 자리가 크게 비므로 촘촘히 채운 뒤 자른다.
    const dense = item.points.slice(0, 1).concat(item.points.slice(1).flatMap((p, i) => walk(item.points[i], p, 3)));
    const pieces: Point[][] = [[]];
    for (const point of dense) {
      const hit = path.some((p) => distance(point, p, p) <= radius + halfWidth(item, point));
      if (!hit) pieces[pieces.length - 1].push(point);
      else if (pieces[pieces.length - 1].length) pieces.push([]);
    }
    return pieces
      .filter((points) => points.length > 1)
      .map((points, i) => ({ ...item, id: `${item.id}.${i}`, points }));
  });
}

export const eraser: PointerTool = {
  kind: 'pointer',
  id: 'eraser',
  label: '지우개',
  icon: Eraser,
  group: 'write',
  sizes: [8, 18, 36],
  defaultSize: 18,
  popover: 'all',
  variants: [
    { id: 'stroke', label: '획' },
    { id: 'partial', label: '부분' },
  ],
  start(context, start) {
    const rub = context.variant === 'partial' ? erasePartial : erase;
    let items = rub(context.items, start, start, context.size);
    let last = start;
    context.draft(items);

    return {
      move(points) {
        for (const point of points) {
          items = rub(items, last, point, context.size);
          last = point;
        }
        context.draft(items);
      },
      end() {
        const changed = items.length !== context.items.length || items.some((item, i) => item !== context.items[i]);
        if (changed) context.commit(items);
        context.draft(null);
      },
      cancel() {
        context.draft(null);
      },
    };
  },
};
