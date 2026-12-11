import { getStroke } from 'perfect-freehand';
import type { Item, Point, StrokeItem } from '../tools/types';
import { nibPoints } from './fountain';
import { inkFor } from './night';
import { TEXTURES, fineness, grainFill, noise } from './grain';
import { LAYER_ALPHA, washLayers } from './wash';

const paths = new WeakMap<StrokeItem, Path2D>();
/** 수채화의 겹겹 */
const washes = new WeakMap<StrokeItem, Path2D[]>();

/** 붓 자국의 테두리 점들 */
function outlineFor(item: StrokeItem): number[][] {
  const marker = item.tool === 'highlighter';
  const texture = item.tool === 'pencil' ? TEXTURES[item.grain ?? 'hb'] : null;
  const fountain = item.tool === 'pen';
  // 마우스로 쓴 것은 필압이 없어 속도로 흉내 낸다.
  const nib = fountain && !item.simulatePressure;
  const length = item.points.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - item.points[i - 1][0], p[1] - item.points[i - 1][1]) : 0), 0);
  // 점이나 아주 짧은 획까지 뾰족하게 만들면 사라진다.
  const taper = nib && length > item.size * 6;
  const level = item.nib ?? 'soft';
  // 짧은 획은 끝이 가늘어지는 길이도 줄인다.
  const tail = Math.min(item.size * 3, length * 0.35);
  const outline = getStroke(nib ? nibPoints(item.points, level) : item.points, {
    size: item.size * (texture?.width ?? 1),
    thinning: marker ? 0 : texture ? 0.4 : 1,
    // 만년필은 nibPoints가 정한 굵기를 그대로 쓴다.
    ...(nib && { easing: (width: number) => width }),
    ...(taper && { start: { taper: item.size * 1.5, cap: true }, end: { taper: tail, cap: true } }),
    smoothing: 0.5,
    streamline: texture ? 0.25 : 0.35,
    simulatePressure: item.simulatePressure,
    last: true,
  });

  return outline;
}

/** 손으로 쓴 획의 평균 굵기(테두리 넓이 ÷ 길이). 보정하면 이 굵기를 그대로 지킨다. */
export function meanWidth(item: StrokeItem): number {
  const outline = outlineFor(item);
  let area = 0;
  outline.forEach(([x, y], i) => {
    const [nx, ny] = outline[(i + 1) % outline.length];
    area += x * ny - nx * y;
  });
  const length = item.points.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - item.points[i - 1][0], p[1] - item.points[i - 1][1]) : 0), 0);
  return length ? Math.abs(area) / 2 / length : item.size;
}

/** 보정한 획의 굵기 배율. 거의 같으면 없는 것으로 */
export function weightFor(item: StrokeItem): number | undefined {
  const base = item.size * (item.tool === 'pencil' ? TEXTURES[item.grain ?? 'hb'].width : 1);
  const ratio = Math.max(0.35, Math.min(1.4, meanWidth(item) / base));
  return Math.abs(ratio - 1) < 0.08 ? undefined : Math.round(ratio * 100) / 100;
}

function washFor(item: StrokeItem): Path2D[] {
  const cached = washes.get(item);
  if (cached) return cached;
  // 곧게 보정한 도형은 선을 따라, 아니면 붓 자국 테두리를 따라 번진다.
  const width = item.size * TEXTURES.water.width * (item.shape ? (item.weight ?? 1) : 1);
  const outline = item.shape ? getStroke(item.points, { size: width, thinning: 0, last: true }) : outlineFor(item);
  const layers = washLayers(outline, width).map((ring) => {
    const path = new Path2D();
    ring.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
    return path;
  });
  washes.set(item, layers);
  return layers;
}

function pathFor(item: StrokeItem): Path2D {
  const cached = paths.get(item);
  if (cached) return cached;
  const texture = item.tool === 'pencil' ? TEXTURES[item.grain ?? 'hb'] : null;
  const fountain = item.tool === 'pen';
  const outline = outlineFor(item);

  // 연필은 가장자리를 조금씩 흔들어 거칠게 만든다.
  const rough = (texture?.rough ?? 0) * fineness(item.size);
  const path = new Path2D();
  outline.forEach(([x, y], i) => {
    // 만년필은 굵은 획의 테두리가 각지지 않게 곡선으로 잇는다.
    if (fountain && i) {
      const [nextX, nextY] = outline[(i + 1) % outline.length];
      path.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
      return;
    }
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
function strokeShape(context: CanvasRenderingContext2D, item: StrokeItem, color: string) {
  const grain = item.tool === 'pencil' ? (item.grain ?? 'hb') : null;
  context.strokeStyle = grain ? grainFill(context, grain, color, item.size) : color;
  context.lineWidth = item.size * (grain ? TEXTURES[grain].width : 1) * (item.weight ?? 1);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.beginPath();
  const points = grain ? roughen(item.points, TEXTURES[grain].rough * fineness(item.size)) : item.points;
  points.forEach(([x, y], i) => (i ? context.lineTo(x, y) : context.moveTo(x, y)));
  context.stroke();
}

/** 연필 도형은 곧은 선도 손그림처럼 살짝 자글거리게 한다 */
function roughen(points: Point[], rough: number): Point[] {
  return points.flatMap((to, i) => {
    if (!i) return [to];
    const from = points[i - 1];
    const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 4));
    return Array.from({ length: steps }, (_, k): Point => {
      const x = from[0] + ((to[0] - from[0]) * (k + 1)) / steps;
      const y = from[1] + ((to[1] - from[1]) * (k + 1)) / steps;
      return [x + (noise(x, y) - 0.5) * rough * 2, y + (noise(y, x) - 0.5) * rough * 2, to[2]];
    });
  });
}

/** pad는 왼쪽·오른쪽에 더 있는 여백. 좌표 0은 그만큼 안쪽이다. */
export function render(canvas: HTMLCanvasElement, items: Item[], logicalWidth: number, pad = 0, night = false) {
  const context = canvas.getContext('2d');
  if (!context) return;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  const scale = canvas.width / (logicalWidth + pad * 2);
  context.setTransform(scale, 0, 0, scale, pad * scale, 0);

  // 형광펜을 먼저 칠해 글씨가 위에 오게 한다.
  for (const highlight of [true, false]) {
    context.globalAlpha = highlight ? 0.4 : 1;
    for (const item of items) {
      if (item.type !== 'stroke' || (item.tool === 'highlighter') !== highlight) continue;
      context.globalAlpha = highlight ? 0.4 : 1;
      const color = inkFor(item.color, night);
      if (item.tool === 'pencil' && item.grain === 'water') {
        context.globalAlpha = LAYER_ALPHA;
        context.fillStyle = grainFill(context, 'water', color, item.size);
        washFor(item).forEach((layer) => context.fill(layer));
        continue;
      }
      if (item.shape) {
        strokeShape(context, item, color);
        continue;
      }
      context.fillStyle = item.tool === 'pencil' ? grainFill(context, item.grain ?? 'hb', color, item.size) : color;
      context.fill(pathFor(item));
    }
  }
  context.globalAlpha = 1;
}
