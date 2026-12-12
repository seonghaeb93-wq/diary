// 연필 질감: 점마다 진하기가 다른 작은 무늬를 만들어 획을 채운다.

/** plain은 자글거림이 없는 펜 */
export type Grain = 'plain' | 'hb' | 'soft' | 'color' | 'water';

interface Texture {
  /** 칠이 비는 비율 */
  holes: number;
  /** 칠한 점의 진하기 범위 */
  alpha: [number, number];
  /** 무늬 점 하나의 크기(페이지 좌표) */
  dot: number;
  /** 가장자리 거칠기(페이지 좌표) */
  rough: number;
  /** 고른 굵기에 곱하는 값 */
  width: number;
}

export const TEXTURES: Record<Grain, Texture> = {
  plain: { holes: 0, alpha: [1, 1], dot: 1, rough: 0, width: 1 },
  hb: { holes: 0.2, alpha: [0.4, 0.85], dot: 0.8, rough: 0.45, width: 1 },
  soft: { holes: 0.08, alpha: [0.65, 1], dot: 0.9, rough: 0.8, width: 1.3 },
  // 색연필: 종이 결의 볼록한 곳에 진하게 묻고 골은 거의 비어 알갱이가 보인다.
  color: { holes: 0, alpha: [0.1, 0.96], dot: 1.5, rough: 1, width: 1.7 },
  // 수채화: 넓은 붓에 얼룩진 옅은 물감. 겹칠수록 진해진다.
  water: { holes: 0, alpha: [0.25, 1], dot: 2.5, rough: 2.2, width: 3.6 },
};

/** 자글거림의 크기. 가는 연필일수록 결과 흔들림도 잘다. */
export const fineness = (size: number) => Math.max(0.12, Math.min(0.8, size / 10));

/** 같은 입력이면 항상 같은 0~1 값. 다시 그려도 질감이 흔들리지 않는다. */
export function noise(x: number, y: number): number {
  let h = (Math.imul(Math.round(x * 4), 374761393) + Math.imul(Math.round(y * 4), 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** 종이 결: 몇 칸에 걸쳐 부드럽게 변하는 0~1 값. side칸마다 이어진다. */
export function tooth(x: number, y: number, cell = 2, side = 128): number {
  const [i, j] = [Math.floor(x / cell), Math.floor(y / cell)];
  const [u, v] = [x / cell - i, y / cell - j];
  const at = (a: number, b: number) => noise((a % (side / cell)) + 900, (b % (side / cell)) + 900);
  const top = at(i, j) * (1 - u) + at(i + 1, j) * u;
  const bottom = at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u;
  return top * (1 - v) + bottom * v;
}

const tiles = new Map<string, HTMLCanvasElement>();

/** 무늬 점 하나의 진하기(0~1) */
function shadeAt(grain: Grain, x: number, y: number): number {
  // 수채화의 진하기는 점이 아니라 넓은 얼룩으로 변한다.
  if (grain === 'water') return tooth(x, y, 16) * 0.85 + noise(y + 500, x) * 0.15;
  if (grain !== 'color') return noise(y + 500, x);
  // 색연필: 잔 결과 굵은 결, 흩어진 알갱이를 섞고 진한 곳과 빈 곳의 차이를 벌린다.
  const paper = tooth(x, y) * 0.55 + tooth(x, y, 8) * 0.2 + noise(y + 500, x) * 0.25;
  return Math.max(0, Math.min(1, (paper - 0.29) / 0.31));
}

function tile(grain: Grain, color: string): HTMLCanvasElement {
  const key = `${grain} ${color}`;
  let canvas = tiles.get(key);
  if (canvas) return canvas;

  const { holes, alpha } = TEXTURES[grain];
  canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d')!;
  context.fillStyle = color;
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      if (noise(x, y) < holes) continue;
      context.globalAlpha = alpha[0] + (alpha[1] - alpha[0]) * shadeAt(grain, x, y);
      context.fillRect(x, y, 1, 1);
    }
  }
  tiles.set(key, canvas);
  return canvas;
}

export function grainFill(context: CanvasRenderingContext2D, grain: Grain, color: string, size: number): CanvasPattern | string {
  if (grain === 'plain') return color;
  const pattern = context.createPattern(tile(grain, color), 'repeat');
  if (!pattern) return color;
  const dot = TEXTURES[grain].dot * Math.max(0.5, fineness(size));
  pattern.setTransform(new DOMMatrix([dot, 0, 0, dot, 0, 0]));
  return pattern;
}
