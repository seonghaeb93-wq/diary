// 연필 질감: 점마다 진하기가 다른 작은 무늬를 만들어 획을 채운다.

export type Grain = 'hb' | 'soft' | 'color';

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
  hb: { holes: 0.2, alpha: [0.4, 0.85], dot: 0.8, rough: 0.45, width: 1 },
  soft: { holes: 0.08, alpha: [0.65, 1], dot: 0.9, rough: 0.8, width: 1.3 },
  color: { holes: 0.3, alpha: [0.45, 0.9], dot: 1.6, rough: 1.2, width: 1.9 },
};

/** 자글거림의 크기. 가는 연필일수록 결과 흔들림도 잘다. */
export const fineness = (size: number) => Math.max(0.12, Math.min(0.8, size / 10));

/** 같은 입력이면 항상 같은 0~1 값. 다시 그려도 질감이 흔들리지 않는다. */
export function noise(x: number, y: number): number {
  let h = (Math.imul(Math.round(x * 4), 374761393) + Math.imul(Math.round(y * 4), 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const tiles = new Map<string, HTMLCanvasElement>();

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
      context.globalAlpha = alpha[0] + (alpha[1] - alpha[0]) * noise(y + 500, x);
      context.fillRect(x, y, 1, 1);
    }
  }
  tiles.set(key, canvas);
  return canvas;
}

export function grainFill(context: CanvasRenderingContext2D, grain: Grain, color: string, size: number): CanvasPattern | string {
  const pattern = context.createPattern(tile(grain, color), 'repeat');
  if (!pattern) return color;
  const dot = TEXTURES[grain].dot * Math.max(0.5, fineness(size));
  pattern.setTransform(new DOMMatrix([dot, 0, 0, dot, 0, 0]));
  return pattern;
}
