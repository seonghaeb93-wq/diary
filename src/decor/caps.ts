// 테이프 양 끝 단면. 테이프 좌표(0~length, -폭/2~폭/2)의 테두리를 만든다.

export const CAPS = [
  { id: 'saw', name: '톱니' },
  { id: 'torn', name: '손으로 찢은' },
  { id: 'flat', name: '반듯하게' },
  { id: 'notch', name: '제비꼬리' },
  { id: 'point', name: '뾰족하게' },
  { id: 'round', name: '둥글게' },
] as const;

export type Cap = (typeof CAPS)[number]['id'];

export const isCap = (value: unknown): value is Cap => CAPS.some((cap) => cap.id === value);

/** 같은 조각은 다시 그려도 같은 모양으로 찢어진다 */
function random(seed: string, i: number): number {
  let h = 2166136261 ^ i;
  for (let k = 0; k < seed.length; k++) h = Math.imul(h ^ seed.charCodeAt(k), 16777619);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** 한쪽 끝의 위→아래 점들. 각 점은 [끝에서 안으로 들어온 거리, y] */
function profile(cap: Cap, width: number, length: number, seed: string): [number, number][] {
  const half = width / 2;
  const most = length / 3;
  const steps = (n: number, inset: (i: number, y: number) => number) =>
    Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const y = -half + (width * i) / n;
      return [Math.min(most, inset(i, y)), y];
    });

  switch (cap) {
    case 'flat':
      return steps(1, () => 0);
    case 'notch':
      return steps(2, (i) => (i === 1 ? width * 0.55 : 0));
    case 'point':
      return steps(2, (i) => (i === 1 ? 0 : width * 0.55));
    case 'round':
      return steps(10, (_, y) => half * (1 - Math.sqrt(Math.max(0, 1 - (y / half) ** 2))));
    case 'torn':
      return steps(16, (i) => width * (0.45 * random(seed, i) ** 1.4 + (i % 2) * 0.07));
    default:
      return steps(5, (i) => (i % 2 ? width * 0.09 : 0));
  }
}

export function tapePath(length: number, width: number, start: Cap = 'saw', end: Cap = 'saw', seed = ''): string {
  const left = profile(start, width, length, `${seed}a`);
  const right = profile(end, width, length, `${seed}b`);
  const n = (value: number) => Math.round(value * 10) / 10;
  const points = [...right.map(([inset, y]) => [length - inset, y]), ...left.slice().reverse()];
  return `M${n(left[0][0])} ${n(-width / 2)}${points.map(([x, y]) => `L${n(x)} ${n(y)}`).join('')}Z`;
}
