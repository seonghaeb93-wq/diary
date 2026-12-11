import { getStroke } from 'perfect-freehand';
import type { Item } from '../tools/types';
import { TEXTURES, grainFill, noise } from './grain';

const paths = new WeakMap<Item, Path2D>();

function pathFor(item: Item): Path2D {
  const cached = paths.get(item);
  if (cached) return cached;

  const marker = item.tool === 'highlighter';
  const texture = item.tool === 'pencil' ? TEXTURES[item.grain ?? 'hb'] : null;
  const outline = getStroke(item.points, {
    size: item.size * (texture?.width ?? 1),
    thinning: marker ? 0 : texture ? 0.4 : 0.6,
    smoothing: 0.5,
    streamline: texture ? 0.25 : 0.35,
    simulatePressure: item.simulatePressure,
    last: true,
  });

  // 연필은 가장자리를 조금씩 흔들어 거칠게 만든다.
  const rough = texture?.rough ?? 0;
  const path = new Path2D();
  outline.forEach(([x, y], i) => {
    const px = rough ? x + (noise(x, y) - 0.5) * rough * 2 : x;
    const py = rough ? y + (noise(y, x) - 0.5) * rough * 2 : y;
    if (i) path.lineTo(px, py);
    else path.moveTo(px, py);
  });
  path.closePath();
  paths.set(item, path);
  return path;
}

/** 보정한 도형은 모서리가 뭉개지지 않게 곧은 선으로 긋는다 */
function strokeShape(context: CanvasRenderingContext2D, item: Item) {
  context.strokeStyle = item.color;
  context.lineWidth = item.size;
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  item.points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
  context.stroke();
}

export function render(canvas: HTMLCanvasElement, items: Item[], logicalWidth: number) {
  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  const scale = canvas.width / logicalWidth;
  context.setTransform(scale, 0, 0, scale, 0, 0);

  // 형광펜을 먼저 칠해 글씨가 위에 오게 한다.
  for (const highlight of [true, false]) {
    context.globalAlpha = highlight ? 0.4 : 1;
    for (const item of items) {
      if ((item.tool === 'highlighter') !== highlight) continue;
      if (item.shape) {
        strokeShape(context, item);
        continue;
      }
      context.fillStyle = item.tool === 'pencil' ? grainFill(context, item.grain ?? 'hb', item.color) : item.color;
      context.fill(pathFor(item));
    }
  }
  context.globalAlpha = 1;
}
