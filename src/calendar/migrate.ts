// 6주가 걸리는 달의 달력이 5줄(마지막 날짜는 칸을 반씩)에서 6줄로 바뀌었다.
// 전에 쓴 것이 같은 날짜 칸에 있도록 옮긴다.
import type { Item } from '../tools/types';
import { CALENDAR, calendarCells, calendarRows, daysInMonth, type Rect } from './grid';

const OLD_HEIGHT = CALENDAR.height / 5;

/** 예전 5줄 배치에서 그 날의 칸 */
function oldRect(first: number, days: number, day: number): Rect {
  const width = CALENDAR.width / 7;
  const index = first + day - 1;
  const overflow = index >= 35;
  const slot = overflow ? index - 7 : index;
  const shared = overflow || (index >= 28 && index + 7 < first + days);
  return {
    x: CALENDAR.x + (slot % 7) * width,
    y: CALENDAR.y + Math.floor(slot / 7) * OLD_HEIGHT + (overflow ? OLD_HEIGHT / 2 : 0),
    width,
    height: shared ? OLD_HEIGHT / 2 : OLD_HEIGHT,
  };
}

const contains = (r: Rect, x: number, y: number) => x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height;

function center(item: Item): [number, number] {
  if (item.type === 'sticker') return [item.x, item.y];
  if (item.type === 'tape') return [(item.x1 + item.x2) / 2, (item.y1 + item.y2) / 2];
  if (item.type === 'text') return [item.x, item.y];
  const xs = item.points.map((p) => p[0]);
  const ys = item.points.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}

/** month:YYYY-MM 의 항목을 새 칸 자리로 옮긴다. 5주 이하인 달과 다른 영역은 그대로 돌려준다. */
export function toSixRows(id: string, items: Item[]): Item[] {
  const found = /^month:(\d{4})-(\d{2})$/.exec(id);
  if (!found) return items;
  const [year, month] = [Number(found[1]), Number(found[2])];
  if (calendarRows(year, month) <= 5) return items;

  const first = new Date(year, month - 1, 1).getDay();
  const days = daysInMonth(year, month);
  const before = Array.from({ length: days }, (_, i) => oldRect(first, days, i + 1));
  const after = calendarCells(year, month).map((cell) => cell.rect);
  const shrink = 5 / 6;

  return items.map((item) => {
    const [x, y] = center(item);
    if (!contains(CALENDAR, x, y)) return item;
    const day = before.findIndex((rect) => contains(rect, x, y));
    // 날짜가 없는 빈칸에 있던 것은 달력 전체가 줄어든 만큼만 옮긴다.
    const from = day < 0 ? CALENDAR : before[day];
    const to = day < 0 ? CALENDAR : after[day];
    // 반 칸에 쓴 것은 늘리지 않는다.
    const scale = day < 0 ? shrink : Math.min(1, to.height / from.height);
    const move = (value: number) => Math.round((to.y + (value - from.y) * scale) * 10) / 10;

    if (item.type === 'sticker' || item.type === 'text') return { ...item, y: move(item.y) };
    if (item.type === 'tape') return { ...item, y1: move(item.y1), y2: move(item.y2) };
    return { ...item, points: item.points.map(([px, py, p]): [number, number, number] => [px, move(py), p]) };
  });
}
