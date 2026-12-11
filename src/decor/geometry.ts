// 붙인 테이프·스티커를 누르고, 옮기고, 키우고, 돌리는 계산. 좌표는 페이지 좌표.
import type { DecorItem, Item } from '../tools/types';

type XY = { x: number; y: number };

export const isDecor = (item: Item): item is DecorItem => item.type !== 'stroke';

const rotate = (x: number, y: number, degrees: number): XY => {
  const a = (degrees * Math.PI) / 180;
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
};

function contains(item: DecorItem, x: number, y: number): boolean {
  if (item.type === 'sticker') {
    const local = rotate(x - item.x, y - item.y, -item.rotation);
    return Math.abs(local.x) <= item.size / 2 && Math.abs(local.y) <= item.size / 2;
  }
  const [dx, dy] = [item.x2 - item.x1, item.y2 - item.y1];
  const length = dx * dx + dy * dy;
  const t = length ? Math.max(0, Math.min(1, ((x - item.x1) * dx + (y - item.y1) * dy) / length)) : 0;
  return Math.hypot(x - item.x1 - t * dx, y - item.y1 - t * dy) <= item.width / 2;
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(Math.max(low, high), value));

/** 다이어리(그 장) 밖으로 나가지 않게 밀어 넣는다. 테이프는 길이를 지키며 옮기고, 장보다 길면 끝을 자른다. */
export function inside(item: DecorItem, width: number, height: number): DecorItem {
  if (item.type === 'sticker') {
    const size = Math.min(item.size, width, height);
    return { ...item, size, x: clamp(item.x, size / 2, width - size / 2), y: clamp(item.y, size / 2, height - size / 2) };
  }
  const m = item.width / 2;
  const shift = (a: number, b: number, limit: number) => (Math.min(a, b) < m ? m - Math.min(a, b) : Math.max(a, b) > limit - m ? limit - m - Math.max(a, b) : 0);
  const [dx, dy] = [shift(item.x1, item.x2, width), shift(item.y1, item.y2, height)];
  return {
    ...item,
    x1: clamp(item.x1 + dx, m, width - m),
    y1: clamp(item.y1 + dy, m, height - m),
    x2: clamp(item.x2 + dx, m, width - m),
    y2: clamp(item.y2 + dy, m, height - m),
  };
}

/** 맨 위에 있는 것 */
export function decorAt(items: Item[], x: number, y: number): DecorItem | undefined {
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    if (isDecor(item) && contains(item, x, y)) return item;
  }
  return undefined;
}

/** 고른 것에 붙는 단추 자리: 지우기와 크기·회전 손잡이 */
export function handles(item: DecorItem): { remove: XY; resize: XY } {
  if (item.type === 'tape') return { remove: { x: item.x1, y: item.y1 }, resize: { x: item.x2, y: item.y2 } };
  const at = (x: number, y: number) => {
    const p = rotate((x * item.size) / 2, (y * item.size) / 2, item.rotation);
    return { x: item.x + p.x, y: item.y + p.y };
  };
  return { remove: at(-1, -1), resize: at(1, 1) };
}

export function moved(item: DecorItem, dx: number, dy: number): DecorItem {
  if (item.type === 'sticker') return { ...item, x: item.x + dx, y: item.y + dy };
  return { ...item, x1: item.x1 + dx, y1: item.y1 + dy, x2: item.x2 + dx, y2: item.y2 + dy };
}

/** 가로·세로에 가까우면 딱 맞춘다 */
export function snapEnd(x1: number, y1: number, x: number, y: number): XY {
  const length = Math.hypot(x - x1, y - y1);
  const angle = Math.atan2(y - y1, x - x1);
  const square = Math.round(angle / (Math.PI / 2)) * (Math.PI / 2);
  if (Math.abs(angle - square) > 0.09) return { x, y };
  return { x: Math.round((x1 + length * Math.cos(square)) * 10) / 10, y: Math.round((y1 + length * Math.sin(square)) * 10) / 10 };
}

/** 손잡이를 (x, y)로 끌었을 때 */
export function resized(item: DecorItem, x: number, y: number, surfaceWidth: number): DecorItem {
  if (item.type === 'tape') {
    const end = snapEnd(item.x1, item.y1, x, y);
    return { ...item, x2: end.x, y2: end.y };
  }
  const distance = Math.hypot(x - item.x, y - item.y);
  const size = Math.max(surfaceWidth * 0.03, Math.min(surfaceWidth * 0.8, distance * Math.SQRT2));
  let rotation = (Math.atan2(y - item.y, x - item.x) * 180) / Math.PI - 45;
  rotation = ((rotation + 540) % 360) - 180;
  if (Math.abs(rotation) < 5) rotation = 0;
  return { ...item, size, rotation };
}
