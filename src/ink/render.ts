import { getStroke } from 'perfect-freehand';
import type { Item } from '../tools/types';

const paths = new WeakMap<Item, Path2D>();

function pathFor(item: Item): Path2D {
  const cached = paths.get(item);
  if (cached) return cached;

  const marker = item.tool === 'highlighter';
  const outline = getStroke(item.points, {
    size: item.size,
    thinning: marker ? 0 : 0.6,
    smoothing: 0.5,
    streamline: 0.35,
    simulatePressure: item.simulatePressure,
    last: true,
  });

  const path = new Path2D();
  outline.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  paths.set(item, path);
  return path;
}

export function render(canvas: HTMLCanvasElement, items: Item[], logicalWidth: number) {
  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  const scale = canvas.width / logicalWidth;
  context.setTransform(scale, 0, 0, scale, 0, 0);

  // 형광펜을 먼저 칠해 펜 글씨가 위에 오게 한다.
  for (const tool of ['highlighter', 'pen'] as const) {
    context.globalAlpha = tool === 'highlighter' ? 0.4 : 1;
    for (const item of items) {
      if (item.tool !== tool) continue;
      context.fillStyle = item.color;
      context.fill(pathFor(item));
    }
  }
  context.globalAlpha = 1;
}
