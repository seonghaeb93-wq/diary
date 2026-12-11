// 내 다이어리의 하루 칸(필기·스티커·테이프)을 사진처럼 고정된 그림 하나로 만든다.
import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { calendarCells, monthKey } from '../calendar/grid';
import { loadSvg } from '../components/exportImage';
import { DecorLayer } from '../decor/DecorShapes';
import { boundsOf, shiftItems } from '../ink/lasso';
import { render } from '../ink/render';
import { store } from '../store/surfaces';
import type { Item } from '../tools/types';

/** 그림 한 변(논리 좌표 1)당 픽셀 수 */
const SCALE = 2;
/** 사진 틀 안의 칸 비율(가로/세로). 이 비율로 만들어 틀에서 잘리지 않게 한다. */
const RATIO = 74 / 70;

/** 달력 칸 안에 중심이 있는 항목들 */
export function itemsInCell(items: Item[], rect: { x: number; y: number; width: number; height: number }): Item[] {
  return items.filter((item) => {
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

/** 그 날짜 칸의 그림(data URL). 칸에 아무것도 없으면 null */
export async function dayPicture(date: string, paper: string, night: boolean): Promise<string | null> {
  const [year, month] = date.split('-').map(Number);
  const cell = calendarCells(year, month).find((one) => one.date === date);
  if (!cell) return null;
  const id = `month:${monthKey(year, month)}`;
  const all = store.items(id) ?? (await store.all()).find((record) => record.id === id)?.items ?? [];
  const here = itemsInCell(all, cell.rect);
  if (!here.length) return null;

  const { x, y } = cell.rect;
  const [width, height] = [Math.max(cell.rect.width, cell.rect.height * RATIO), Math.max(cell.rect.height, cell.rect.width / RATIO)];
  const [ox, oy] = [(width - cell.rect.width) / 2, (height - cell.rect.height) / 2];
  const moved = shiftItems(here, here.map((item) => item.id), ox - x, oy - y);
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * SCALE);
  canvas.height = Math.ceil(height * SCALE);
  const context = canvas.getContext('2d')!;
  context.fillStyle = paper;
  context.fillRect(0, 0, canvas.width, canvas.height);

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
  render(ink, moved, width, 0, night);
  context.drawImage(ink, 0, 0);
  return canvas.toDataURL('image/webp', 0.92);
}
