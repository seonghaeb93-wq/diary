import { Eraser } from 'lucide-react';
import type { Item, Point, PointerTool } from './types';

/** 점 p에서 선분 ab까지의 거리 */
function distance(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

/** from→to로 지우개가 지나갈 때 닿은 획을 뺀 목록 */
export function erase(items: Item[], from: Point, to: Point, radius: number): Item[] {
  // 빠르게 움직여도 사이를 건너뛰지 않도록 경로를 잘게 나눈다.
  const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / radius));
  const path = Array.from({ length: steps + 1 }, (_, i): Point => [
    from[0] + ((to[0] - from[0]) * i) / steps,
    from[1] + ((to[1] - from[1]) * i) / steps,
    0,
  ]);

  return items.filter((item) => {
    const reach = radius + item.size / 2;
    return !item.points.some((point, i) => {
      const next = item.points[i + 1] ?? point;
      return path.some((p) => distance(p, point, next) <= reach);
    });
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
  start(context, start) {
    let items = erase(context.items, start, start, context.size);
    let last = start;
    context.draft(items);

    return {
      move(points) {
        for (const point of points) {
          items = erase(items, last, point, context.size);
          last = point;
        }
        context.draft(items);
      },
      end() {
        if (items.length !== context.items.length) context.commit(items);
        context.draft(null);
      },
    };
  },
};
