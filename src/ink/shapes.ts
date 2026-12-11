// 손으로 그린 획이 직선·원·삼각형·사각형·별이면 반듯한 점 목록으로 바꾼다.
import type { Point } from '../tools/types';

type XY = { x: number; y: number };

const dist = (a: XY, b: XY) => Math.hypot(a.x - b.x, a.y - b.y);

function offLine(p: XY, a: XY, b: XY): number {
  const length = dist(a, b);
  if (!length) return dist(p, a);
  return Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / length;
}

/** 꺾이는 점만 남긴다 (Ramer–Douglas–Peucker) */
function simplify(points: XY[], tolerance: number): XY[] {
  if (points.length < 3) return points;
  const [first, last] = [points[0], points[points.length - 1]];
  let far = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = offLine(points[i], first, last);
    if (d > far) [far, index] = [d, i];
  }
  if (far <= tolerance) return [first, last];
  return [...simplify(points.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(points.slice(index), tolerance)];
}

/** b에서 방향이 꺾이는 각(라디안, 부호 있음) */
function turn(a: XY, b: XY, c: XY): number {
  const angle = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(b.y - a.y, b.x - a.x);
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

/** 닫힌 획의 모서리들 */
function corners(points: XY[], center: XY, size: number): XY[] {
  // 변 중간에서 시작하면 가짜 모서리가 생기므로 가장 먼 점에서 시작한다.
  let start = 0;
  points.forEach((p, i) => {
    if (dist(p, center) > dist(points[start], center)) start = i;
  });
  const loop = [...points.slice(start), ...points.slice(0, start), points[start]];
  const found = simplify(loop, size * 0.045).slice(0, -1);

  // 서로 붙은 점과 거의 일직선인 점은 모서리가 아니다.
  const apart = found.filter((p, i) => i === 0 || dist(p, found[i - 1]) > size * 0.08);
  return apart.filter((p, i) => Math.abs(turn(apart[(i + apart.length - 1) % apart.length], p, apart[(i + 1) % apart.length])) > 0.4);
}

function star(center: XY, radius: number, angle: number, inner: number): XY[] {
  return Array.from({ length: 10 }, (_, i) => {
    const r = i % 2 ? radius * inner : radius;
    const a = angle + (i * Math.PI) / 5;
    return { x: center.x + r * Math.cos(a), y: center.y + r * Math.sin(a) };
  });
}

/** 한 번에 겹쳐 그리는 별 */
function pentagram(center: XY, radius: number, angle: number): XY[] {
  return Array.from({ length: 5 }, (_, i) => {
    const a = angle + (i * 4 * Math.PI) / 5;
    return { x: center.x + radius * Math.cos(a), y: center.y + radius * Math.sin(a) };
  });
}

/** 네 각이 직각에 가까우면 직사각형, 아니면 그대로 */
function rectangle(quad: XY[]): XY[] {
  const square = quad.every((p, i) => Math.abs(Math.abs(turn(quad[(i + 3) % 4], p, quad[(i + 1) % 4])) - Math.PI / 2) < 0.4);
  if (!square) return quad;

  // 네 변의 방향을 90도 단위로 겹쳐 평균 낸다.
  let sin = 0;
  let cos = 0;
  quad.forEach((p, i) => {
    const next = quad[(i + 1) % 4];
    const a = 4 * Math.atan2(next.y - p.y, next.x - p.x);
    sin += Math.sin(a);
    cos += Math.cos(a);
  });
  let angle = Math.atan2(sin, cos) / 4;
  if (Math.abs(angle) < 0.14) angle = 0;

  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const local = quad.map((p) => ({ u: p.x * c + p.y * s, v: -p.x * s + p.y * c }));
  const us = local.map((p) => p.u).sort((a, b) => a - b);
  const vs = local.map((p) => p.v).sort((a, b) => a - b);
  const [left, right, top, bottom] = [(us[0] + us[1]) / 2, (us[2] + us[3]) / 2, (vs[0] + vs[1]) / 2, (vs[2] + vs[3]) / 2];
  return [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ].map(([u, v]) => ({ x: u * c - v * s, y: u * s + v * c }));
}

function closedShape(points: XY[]): XY[] | null {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const box = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  const size = Math.hypot(maxX - minX, maxY - minY);
  const found = corners(points, box, size);
  const n = found.length;
  const close = (shape: XY[]) => [...shape, shape[0]];
  if (n < 3) return ellipse();

  const center = { x: found.reduce((s, p) => s + p.x, 0) / n, y: found.reduce((s, p) => s + p.y, 0) / n };
  const radii = found.map((p) => dist(p, center));
  const outer = Math.max(...radii);
  const angleOf = (p: XY) => Math.atan2(p.y - center.y, p.x - center.x);

  // 다섯 꼭짓점을 건너뛰며 이은 별은 두 바퀴를 돈다.
  const turning = found.reduce((s, p, i) => s + turn(found[(i + n - 1) % n], p, found[(i + 1) % n]), 0);
  if (n === 5 && Math.abs(turning) > 3 * Math.PI) {
    const direction = Math.sign(turning);
    const shape = pentagram(center, radii.reduce((s, r) => s + r, 0) / n, angleOf(found[0]));
    // 그린 방향이 반대면 꼭짓점 순서를 뒤집는다.
    return close(direction > 0 ? shape : [shape[0], ...shape.slice(1).reverse()]);
  }

  // 테두리를 따라 그린 별: 바깥 점과 안쪽 점이 번갈아 나온다.
  if (n >= 8 && n <= 12) {
    const tips = found.filter((_, i) => radii[i] > outer * 0.72);
    const dips = radii.filter((r) => r <= outer * 0.72);
    if (tips.length === 5 && dips.length >= 4) {
      const radius = tips.reduce((s, p) => s + dist(p, center), 0) / 5;
      const inner = dips.reduce((s, r) => s + r, 0) / dips.length / radius;
      return close(star(center, radius, angleOf(tips[0]), inner));
    }
  }

  if (n === 3) return close(found);
  if (n === 4) return close(rectangle(found));
  return ellipse() ?? (n <= 6 ? close(found) : null);

  function ellipse(): XY[] | null {
    let [rx, ry] = [(maxX - minX) / 2, (maxY - minY) / 2];
    if (!rx || !ry) return null;
    const error = points.reduce((s, p) => s + Math.abs(Math.hypot((p.x - box.x) / rx, (p.y - box.y) / ry) - 1), 0) / points.length;
    if (error > 0.07) return null;
    if (Math.abs(rx - ry) < Math.max(rx, ry) * 0.12) rx = ry = (rx + ry) / 2;
    return Array.from({ length: 73 }, (_, i) => ({
      x: box.x + rx * Math.cos((i * Math.PI) / 36),
      y: box.y + ry * Math.sin((i * Math.PI) / 36),
    }));
  }
}

/** 도형으로 알아보면 꼭짓점 목록, 아니면 null */
export function recognizeShape(raw: Point[]): Point[] | null {
  const points = raw.map(([x, y]) => ({ x, y }));
  if (points.length < 5) return null;

  // 점 간격이 고르도록 다시 찍는다. 천천히 그린 곳에 점이 몰려 있기 때문이다.
  const even: XY[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1];
    const steps = Math.ceil(dist(from, points[i]) / 4);
    for (let k = 1; k <= steps; k++) {
      const next = { x: from.x + ((points[i].x - from.x) * k) / steps, y: from.y + ((points[i].y - from.y) * k) / steps };
      if (dist(next, even[even.length - 1]) >= 3) even.push(next);
    }
  }

  const length = even.reduce((s, p, i) => (i ? s + dist(p, even[i - 1]) : 0), 0);
  const [first, last] = [even[0], even[even.length - 1]];
  const extent = Math.max(...even.map((p) => dist(p, first)));
  // 글씨의 짧은 획은 건드리지 않는다.
  if (extent < 40) return null;

  const pressure = 0.5;
  const output = (shape: XY[]) => shape.map((p): Point => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, pressure]);

  const chord = dist(first, last);
  if (chord > length * 0.92 && even.every((p) => offLine(p, first, last) < chord * 0.07)) {
    const end = { ...last };
    // 거의 수평·수직인 선은 맞춰 준다.
    if (Math.abs(end.y - first.y) < chord * 0.07) end.y = first.y;
    if (Math.abs(end.x - first.x) < chord * 0.07) end.x = first.x;
    return output([first, end]);
  }

  if (chord > Math.max(30, length * 0.12)) return null;
  const shape = closedShape(even);
  return shape && output(shape);
}
