// 붙인 테이프·스티커를 누르고, 옮기고, 키우고, 돌리는 계산. 좌표는 페이지 좌표.
import type { DecorItem, Item } from '../tools/types';

type XY = { x: number; y: number };

/** 저장해 둔 순서대로. 순서에 없는 것(새로 넣은 것)은 뒤에 원래 순서로 */
export function arranged(ids: string[], order: string[] = []): string[] {
  const kept = order.filter((id) => ids.includes(id));
  return [...kept, ...ids.filter((id) => !kept.includes(id))];
}

/** id를 target이 있던 자리로 옮긴다 */
export function moveTo(ids: string[], id: string, target: string): string[] {
  const to = ids.indexOf(target);
  if (to < 0 || !ids.includes(id) || id === target) return ids;
  const rest = ids.filter((other) => other !== id);
  return [...rest.slice(0, to), id, ...rest.slice(to)];
}

export const isDecor = (item: Item): item is DecorItem => item.type === 'tape' || item.type === 'sticker';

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
  return Math.hypot(x - item.x1 - t * dx, y - item.y1 - t * dy) <= Math.max(14, item.width / 2);
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(Math.max(low, high), value));

/**
 * 다이어리(그 장) 밖으로 나가지 않게 밀어 넣는다. 테이프는 길이를 지키며 옮기고, 장보다 길면 끝을 자른다.
 * pad는 양옆에 더 있는 여백이다.
 */
export function inside(item: DecorItem, width: number, height: number, pad = 0): DecorItem {
  const [left, right] = [-pad, width + pad];
  if (item.type === 'sticker') {
    const size = Math.min(item.size, right - left, height);
    return { ...item, size, x: clamp(item.x, left + size / 2, right - size / 2), y: clamp(item.y, size / 2, height - size / 2) };
  }
  const m = item.width / 2;
  const shift = (a: number, b: number, low: number, high: number) =>
    Math.min(a, b) < low ? low - Math.min(a, b) : Math.max(a, b) > high ? high - Math.max(a, b) : 0;
  const [dx, dy] = [shift(item.x1, item.x2, left + m, right - m), shift(item.y1, item.y2, m, height - m)];
  return {
    ...item,
    x1: clamp(item.x1 + dx, left + m, right - m),
    y1: clamp(item.y1 + dy, m, height - m),
    x2: clamp(item.x2 + dx, left + m, right - m),
    y2: clamp(item.y2 + dy, m, height - m),
  };
}

export type Order = 'back' | 'backward' | 'forward' | 'front';

/** 차지하는 네모 [왼, 위, 오른, 아래] */
function bounds(item: DecorItem): [number, number, number, number] {
  if (item.type === 'sticker') return [item.x - item.size / 2, item.y - item.size / 2, item.x + item.size / 2, item.y + item.size / 2];
  const m = item.width / 2;
  return [Math.min(item.x1, item.x2) - m, Math.min(item.y1, item.y2) - m, Math.max(item.x1, item.x2) + m, Math.max(item.y1, item.y2) + m];
}

function overlaps(a: DecorItem, b: DecorItem): boolean {
  const [p, q] = [bounds(a), bounds(b)];
  return p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
}

/**
 * 겹치는 순서를 바꾼 목록. 한 칸은 '겹쳐 있는' 다음 것을 넘어간다.
 * 바뀔 것이 없으면 받은 목록을 그대로 돌려준다.
 */
export function reorder(items: Item[], id: string, how: Order): Item[] {
  const at = items.findIndex((item) => item.id === id);
  const item = items[at];
  if (!item || !isDecor(item)) return items;
  const rest = items.filter((other) => other !== item);
  /** rest에서 item을 끼울 자리. 지금 자리는 at */
  let to = at;
  const over = (other: Item) => isDecor(other) && overlaps(item, other);
  if (how === 'front') to = rest.length;
  else if (how === 'back') to = 0;
  else if (how === 'forward') {
    const next = rest.findIndex((other, i) => i >= at && over(other));
    if (next >= 0) to = next + 1;
  } else {
    for (let i = at - 1; i >= 0; i--) {
      if (over(rest[i])) {
        to = i;
        break;
      }
    }
  }
  const above = (list: Item[]) => list.filter(isDecor).map((other) => other.id).join();
  const next = [...rest.slice(0, to), item, ...rest.slice(to)];
  return above(next) === above(items) ? items : next;
}

/** 맨 위에 있는 것 */
export function decorAt(items: Item[], x: number, y: number): DecorItem | undefined {
  for (let i = items.length - 1; i >= 0; i--) {
    const item = items[i];
    if (isDecor(item) && contains(item, x, y)) return item;
  }
  return undefined;
}

/** 고른 것에 붙는 단추 자리: 지우기, 크기·회전, 수정, 스티커는 좌우 뒤집기까지. unit은 화면 1px이 페이지 좌표로 얼마인지 */
export function handles(item: DecorItem, unit = 1): { remove: XY; resize: XY; edit: XY; flip?: XY } {
  if (item.type === 'tape') {
    // 가운데에서 폭 방향 위쪽. 위가 좁으면 아래쪽
    const length = Math.hypot(item.x2 - item.x1, item.y2 - item.y1) || 1;
    let [nx, ny] = [(item.y2 - item.y1) / length, -(item.x2 - item.x1) / length];
    if (ny > 0) [nx, ny] = [-nx, -ny];
    const away = item.width / 2 + 24 * unit;
    const middle = { x: (item.x1 + item.x2) / 2, y: (item.y1 + item.y2) / 2 };
    const side = middle.y + ny * away < 14 * unit ? -1 : 1;
    return {
      remove: { x: item.x1, y: item.y1 },
      resize: { x: item.x2, y: item.y2 },
      edit: { x: middle.x + nx * away * side, y: middle.y + ny * away * side },
    };
  }
  const at = (x: number, y: number) => {
    const p = rotate((x * item.size) / 2, (y * item.size) / 2, item.rotation);
    return { x: item.x + p.x, y: item.y + p.y };
  };
  return { remove: at(-1, -1), resize: at(1, 1), edit: at(1, -1), flip: at(-1, 1) };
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
