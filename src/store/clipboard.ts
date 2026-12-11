// 올가미로 복사한 필기. 앱을 켜 둔 동안만 남고, 달을 넘겨도 붙여넣을 수 있다.
import { boundsOf, shiftStrokes } from '../ink/lasso';
import { newId } from '../tools/decor';
import type { StrokeItem } from '../tools/types';

const KEEP = 8;
let history: StrokeItem[][] = [];

export const clipboard = {
  /** 새것부터 */
  list: () => history,
  copy(strokes: StrokeItem[]) {
    if (strokes.length) history = [strokes, ...history].slice(0, KEEP);
  },
  /** (x, y)가 가운데가 되게 새 획으로 만든다 */
  paste(strokes: StrokeItem[], x: number, y: number): StrokeItem[] {
    const fresh = strokes.map((stroke) => ({ ...stroke, id: newId() }));
    const ids = fresh.map((stroke) => stroke.id);
    const box = boundsOf(fresh, ids)!;
    return shiftStrokes(fresh, ids, x - (box.left + box.right) / 2, y - (box.top + box.bottom) / 2) as StrokeItem[];
  },
};
