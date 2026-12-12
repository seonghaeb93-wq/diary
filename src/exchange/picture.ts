// 내 다이어리의 하루 칸을 사진 찍듯 네모난 그림 하나로 만든다(흰 칸·날짜·필기·스티커·테이프).
import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { config } from '../../diary.config';
import { calendarCells, monthKey, type DayCell } from '../calendar/grid';
import { lunarLabel } from '../calendar/lunar';
import { loadSvg } from '../components/exportImage';
import { DecorLayer } from '../decor/DecorShapes';
import { holidaysFor } from '../holidays';
import { boundsOf, shiftItems } from '../ink/lasso';
import { render } from '../ink/render';
import { store } from '../store/surfaces';
import type { Theme } from '../themes';
import type { Item } from '../tools/types';

/** 그림 한 변(논리 좌표 1)당 픽셀 수 */
const SCALE = 2;
/** 사진 틀 안 사진 칸의 비율(가로/세로) */
const FRAME_RATIO = 74 / 70;

/** 달력 칸 안에 중심이 있는 항목들 */
export function itemsInCell(items: Item[], rect: { x: number; y: number; width: number; height: number }): Item[] {
  return items.filter((item) => {
    // 글상자는 그림에 담지 않는다.
    if (item.type === 'text') return false;
    const box = boundsOf(items, [item.id]);
    if (!box) return false;
    const [cx, cy] = [(box.left + box.right) / 2, (box.top + box.bottom) / 2];
    return cx >= rect.x && cx <= rect.x + rect.width && cy >= rect.y && cy <= rect.y + rect.height;
  });
}

/** 그날 칸에 쓴 것이 있는 날짜들("2027-06-05") */
export async function decoratedDays(year: number, month: number): Promise<Set<string>> {
  const id = `month:${monthKey(year, month)}`;
  const items = store.items(id) ?? (await store.all()).find((record) => record.id === id)?.items ?? [];
  return new Set(calendarCells(year, month).filter((cell) => itemsInCell(items, cell.rect).length).map((cell) => cell.date));
}

export interface DayPicture {
  data: string;
  /** 다이어리에서의 크기(논리 좌표). 붙일 때 크기를 정하는 데 쓴다 */
  width: number;
  height: number;
}

export interface DayPictureLook {
  theme: Theme;
  /** 음력 표시를 켰으면 칸에도 담는다 */
  lunar: boolean;
  /** 즉석사진 틀에 넣을 것이면 틀 비율에 맞춰 잘리지 않게 한다 */
  framed: boolean;
}

/** 달력에 인쇄된 것: 흰 칸, 테두리, 날짜, 공휴일, 음력. 달력 화면(MonthBackground)과 같은 자리에 그린다 */
function printCell(context: CanvasRenderingContext2D, cell: DayCell, { theme, lunar }: DayPictureLook) {
  const holiday = holidaysFor(config.country, config.year)?.[cell.date];
  const { x, y, width, height } = cell.rect;
  const write = (text: string, atX: number, atY: number, size: number, color: string, align: CanvasTextAlign = 'left') => {
    context.font = `${size}px system-ui, 'Noto Sans KR', sans-serif`;
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(text, atX, atY);
  };
  context.strokeStyle = theme.line;
  context.lineWidth = 1.5;
  context.strokeRect(x, y, width, height);
  write(String(cell.day), x + 18, y + 22, 17, cell.weekday === 0 || holiday ? theme.sunday : cell.weekday === 6 ? theme.saturday : theme.subtext, 'center');
  if (holiday) write(holiday, x + 34, y + 21, 13, theme.sunday);
  if (lunar) write(lunarLabel(cell.date), x + width - 6, y + height - 7, 11, theme.subtext, 'right');
}

/** 그 날짜 칸을 찍은 그림. 칸에 아무것도 없으면 null */
export async function dayPicture(date: string, look: DayPictureLook): Promise<DayPicture | null> {
  const [year, month] = date.split('-').map(Number);
  const cell = calendarCells(year, month).find((one) => one.date === date);
  if (!cell) return null;
  const id = `month:${monthKey(year, month)}`;
  const all = store.items(id) ?? (await store.all()).find((record) => record.id === id)?.items ?? [];
  const here = itemsInCell(all, cell.rect);
  if (!here.length) return null;

  // 칸 하나를 그대로 찍는다(테두리가 보이게 1만큼 바깥까지). 칸 밖으로 넘친 부분은 담지 않는다.
  const [left, top] = [cell.rect.x - 1, cell.rect.y - 1];
  const [right, bottom] = [cell.rect.x + cell.rect.width + 1, cell.rect.y + cell.rect.height + 1];
  let [width, height] = [right - left, bottom - top];
  if (look.framed) [width, height] = [Math.max(width, height * FRAME_RATIO), Math.max(height, width / FRAME_RATIO)];
  const [dx, dy] = [(width - (right - left)) / 2 - left, (height - (bottom - top)) / 2 - top];
  const moved = shiftItems(here, here.map((item) => item.id), dx, dy);
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * SCALE);
  canvas.height = Math.ceil(height * SCALE);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.save();
  context.scale(SCALE, SCALE);
  context.translate(dx, dy);
  printCell(context, cell, look);
  context.restore();

  // 스티커·테이프는 필기 아래에 그려진다.
  const host = document.createElement('div');
  const root = createRoot(host);
  flushSync(() => root.render(createElement(DecorLayer, { items: moved, width, height, selected: null, unit: 1 })));
  const layer = host.querySelector('svg');
  if (layer) context.drawImage(await loadSvg(layer as SVGSVGElement, canvas.width, canvas.height), 0, 0);
  root.unmount();

  const ink = document.createElement('canvas');
  ink.width = canvas.width;
  ink.height = canvas.height;
  // 흰 종이에 붙이므로 어두운 속지용 색 바꿈 없이 원래 색으로 그린다.
  render(ink, moved, width, 0, false);
  context.drawImage(ink, 0, 0);
  return { data: canvas.toDataURL('image/webp', 0.92), width, height };
}
