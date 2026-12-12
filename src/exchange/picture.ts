// 내 다이어리의 하루 칸(필기·스티커·테이프)을 바탕이 투명한 그림 하나로 만든다.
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
/** 그림 둘레의 여유(논리 좌표). 굵은 획의 가장자리가 잘리지 않게 한다. */
const MARGIN = 12;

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

/** 그 날짜 칸에 쓰고 붙인 것만 담은 그림. 칸에 아무것도 없으면 null. 틀에 넣을 것이면 틀 비율에 맞춰 잘리지 않게 한다. */
export async function dayPicture(date: string, framed: boolean): Promise<DayPicture | null> {
  const [year, month] = date.split('-').map(Number);
  const cell = calendarCells(year, month).find((one) => one.date === date);
  if (!cell) return null;
  const id = `month:${monthKey(year, month)}`;
  const all = store.items(id) ?? (await store.all()).find((record) => record.id === id)?.items ?? [];
  const here = itemsInCell(all, cell.rect);
  if (!here.length) return null;

  // 칸을 넘겨 쓴 것도 잘리지 않게, 칸이 아니라 쓴 것 전체를 감싸는 크기로 만든다.
  const box = boundsOf(here, here.map((item) => item.id))!;
  let [width, height] = [box.right - box.left + MARGIN * 2, box.bottom - box.top + MARGIN * 2];
  if (framed) [width, height] = [Math.max(width, height * FRAME_RATIO), Math.max(height, width / FRAME_RATIO)];
  const moved = shiftItems(here, here.map((item) => item.id), (width - (box.right - box.left)) / 2 - box.left, (height - (box.bottom - box.top)) / 2 - box.top);
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * SCALE);
  canvas.height = Math.ceil(height * SCALE);
  const context = canvas.getContext('2d')!;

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
