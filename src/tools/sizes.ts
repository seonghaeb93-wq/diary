// 굵기를 0~100 눈금으로 고른다. 50·75·100은 도구의 작은·중간·큰 굵기이고, 0은 가장 작은 것의 1/5이다.

type Points = [level: number, size: number][];

const points = ([small, medium, large]: number[]): Points => [
  [0, small / 5],
  [50, small],
  [75, medium],
  [100, large],
];

/** x가 from에 놓인 비율 그대로 to 쪽 값을 읽는다 */
function between(value: number, pairs: [from: number, to: number][]): number {
  const i = Math.max(1, pairs.findIndex(([from]) => value <= from));
  const [[x1, y1], [x2, y2]] = [pairs[i - 1], pairs[i]];
  return y1 + ((value - x1) / (x2 - x1)) * (y2 - y1);
}

export function sizeAt(level: number, sizes: number[]): number {
  const clamped = Math.max(0, Math.min(100, level));
  return Math.round(between(clamped, points(sizes)) * 100) / 100;
}

export function levelOf(size: number, sizes: number[]): number {
  const scale = points(sizes);
  const clamped = Math.max(scale[0][1], Math.min(scale[3][1], size));
  return Math.round(between(clamped, scale.map(([level, at]) => [at, level])));
}
