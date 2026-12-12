// 내 다이어리의 하루 칸을 사진 찍듯 네모난 그림 하나로 만든다(흰 칸·날짜·필기·스티커·테이프·글상자).
import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { config } from '../../diary.config';
import { PAGE, calendarCells, monthKey, type DayCell } from '../calendar/grid';
import { lunarLabel } from '../calendar/lunar';
import { loadSvg, loadText } from '../components/exportImage';
import { DecorLayer } from '../decor/DecorShapes';
import { holidaysFor } from '../holidays';
import { boundsOf, extentOf, shiftItems } from '../ink/lasso';
import { render } from '../ink/render';
import { store } from '../store/surfaces';
import type { Theme } from '../themes';
import { TEXT_CSS, sanitize } from '../text/html';
import type { Item, TextItem } from '../tools/types';

/** 그림 한 변(논리 좌표 1)당 픽셀 수 */
const SCALE = 2;
/** 칸 테두리 바깥으로 이만큼 더 오린다 */
const EDGE = 5;
/** 사진 틀 안 사진 칸의 비율(가로/세로) */
const FRAME_RATIO = 74 / 70;

/** 달력 칸 안에 중심이 있는 항목들 */
export function itemsInCell(items: Item[], rect: { x: number; y: number; width: number; height: number }): Item[] {
  return items.filter((item) => {
    const box = boundsOf(items, [item.id]);
    if (!box) return false;
    // 글상자는 칸보다 넓을 수 있어 글이 시작하는 자리로 어느 칸인지 정한다. 나머지는 한가운데로.
    const [cx, cy] = item.type === 'text' ? [item.x + 12, item.y + 20] : [(box.left + box.right) / 2, (box.top + box.bottom) / 2];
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

/** 글상자들을 화면과 같은 모양으로 올려 둔 층. 그림으로 바꾸는 데 쓴다. left는 그림이 장에서 시작하는 x */
function textLayer(texts: TextItem[], left: number): HTMLElement {
  const layer = document.createElement('div');
  layer.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;pointer-events:none';
  const style = document.createElement('style');
  style.textContent = TEXT_CSS;
  layer.append(style);
  for (const item of texts) {
    const box = document.createElement('div');
    box.className = 'text-box';
    // 화면과 같이: 알아서 늘어나는 상자는 장의 오른쪽 끝에서 줄을 바꾼다.
    const size = item.fixed ? `width:${item.w}px` : `width:max-content;max-width:${Math.max(60, PAGE.width - (item.x + left))}px`;
    box.style.cssText = `position:absolute;left:${item.x}px;top:${item.y}px;${size};text-align:left`;
    const content = document.createElement('div');
    content.className = 'text-content';
    if (item.line) content.style.lineHeight = String(item.line);
    content.innerHTML = sanitize(item.html);
    box.append(content);
    layer.append(box);
  }
  document.body.append(layer);
  return layer;
}

/** 그 날짜 칸을 찍은 그림. 칸에 아무것도 없으면 null */
export async function dayPicture(date: string, look: DayPictureLook): Promise<DayPicture | null> {
  const [year, month] = date.split('-').map(Number);
  const cell = calendarCells(year, month).find((one) => one.date === date);
  if (!cell) return null;
  const id = `month:${monthKey(year, month)}`;
  const all = store.items(id) ?? (await store.all()).find((record) => record.id === id)?.items ?? [];
  if (!itemsInCell(all, cell.rect).length) return null;

  // 다이어리에 보이는 그대로 네모낳게 오려 낸다. 테두리에 걸쳐 그린 선이 잘리지 않게 조금 바깥까지 담고,
  // 옆 칸에서 넘어온 것도 이 네모 안에 보이면 함께 담는다. 네모 밖은 잘린다.
  const [left, top] = [cell.rect.x - EDGE, cell.rect.y - EDGE];
  const [width, height] = [cell.rect.width + EDGE * 2, cell.rect.height + EDGE * 2];
  const seen = all.filter((item) => {
    const box = extentOf(item);
    // 글상자의 실제 높이는 여기서 알 수 없어 넉넉히 본다.
    const bottom = item.type === 'text' ? Infinity : (box?.bottom ?? 0);
    return !!box && box.right >= left && box.left <= left + width && bottom >= top && box.top <= top + height;
  });
  const moved = shiftItems(seen, seen.map((item) => item.id), -left, -top);
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * SCALE);
  canvas.height = Math.ceil(height * SCALE);
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.save();
  context.scale(SCALE, SCALE);
  context.translate(-left, -top);
  printCell(context, cell, look);
  context.restore();

  // 스티커·테이프는 필기 아래에 그려진다.
  const host = document.createElement('div');
  const root = createRoot(host);
  flushSync(() => root.render(createElement(DecorLayer, { items: moved.filter((item) => item.type !== 'text'), width, height, selected: null, unit: 1 })));
  const layer = host.querySelector('svg');
  if (layer) context.drawImage(await loadSvg(layer as SVGSVGElement, canvas.width, canvas.height), 0, 0);
  root.unmount();

  const ink = document.createElement('canvas');
  ink.width = canvas.width;
  ink.height = canvas.height;
  // 흰 종이에 붙이므로 어두운 속지용 색 바꿈 없이 원래 색으로 그린다.
  render(ink, moved.filter((item) => item.type !== 'text'), width, 0, false);
  context.drawImage(ink, 0, 0);

  // 글상자는 필기 위에 있다.
  const moving = moved.filter((item): item is TextItem => item.type === 'text');
  if (moving.length) {
    const layer = textLayer(moving, left);
    layer.style.width = `${width}px`;
    layer.style.height = `${height}px`;
    try {
      context.drawImage(await loadText(layer, canvas.width, canvas.height), 0, 0);
    } finally {
      layer.remove();
    }
  }

  if (!look.framed) return { data: canvas.toDataURL('image/webp', 0.92), width, height };
  // 사진 틀에서 잘리지 않게 틀의 비율만큼 흰 여백을 둔다.
  const [wide, tall] = [Math.max(width, height * FRAME_RATIO), Math.max(height, width / FRAME_RATIO)];
  const mat = document.createElement('canvas');
  mat.width = Math.ceil(wide * SCALE);
  mat.height = Math.ceil(tall * SCALE);
  const under = mat.getContext('2d')!;
  under.fillStyle = '#ffffff';
  under.fillRect(0, 0, mat.width, mat.height);
  under.drawImage(canvas, Math.round((mat.width - canvas.width) / 2), Math.round((mat.height - canvas.height) / 2));
  return { data: mat.toDataURL('image/webp', 0.92), width: wide, height: tall };
}
