// 올가미로 고른 필기를 투명 배경의 그림으로 만든다. 스티커북의 '내 스티커' 장에 넣는 용도.
import type { Item } from '../tools/types';
import { boundsOf, shiftItems } from './lasso';
import { render } from './render';

/** 만든 그림의 긴 쪽 길이(px). 스티커북이 줄여서 저장하는 크기에 맞춘다. */
const TARGET = 600;
/** 획 둘레에 남기는 여백(페이지 좌표) */
const MARGIN = 6;

/** 고른 획만으로 그림(data URL)을 만든다. 고른 획이 없으면 null */
export function pictureOf(items: Item[], ids: string[]): string | null {
  const strokes = items.filter((item) => item.type === 'stroke' && ids.includes(item.id));
  const box = boundsOf(strokes, strokes.map((item) => item.id));
  if (!box) return null;
  const [width, height] = [box.right - box.left + MARGIN * 2, box.bottom - box.top + MARGIN * 2];
  const scale = Math.min(4, TARGET / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  // 맨 왼쪽 위가 여백만큼 안쪽에 오도록 옮겨서 그린다. 어두운 속지에서 골랐어도 원래 색으로 그린다.
  render(canvas, shiftItems(strokes, strokes.map((item) => item.id), MARGIN - box.left, MARGIN - box.top), width, 0, false);
  return canvas.toDataURL('image/webp', 0.92);
}
