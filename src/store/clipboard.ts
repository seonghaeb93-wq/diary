// 올가미로 복사한 필기. 앱을 켜 둔 동안만 남고, 달을 넘겨도 붙여넣을 수 있다.
import { boundsOf, shiftItems } from '../ink/lasso';
import { newId } from '../tools/decor';
import type { Item } from '../tools/types';

const KEEP = 8;
let history: Item[][] = [];

export const clipboard = {
  /** 새것부터 */
  list: () => history,
  copy(copied: Item[]) {
    if (copied.length) history = [copied, ...history].slice(0, KEEP);
  },
  /** (x, y)가 가운데가 되게 새 항목으로 만든다 */
  paste(copied: Item[], x: number, y: number): Item[] {
    const fresh = copied.map((item) => ({ ...item, id: newId() }));
    const ids = fresh.map((item) => item.id);
    const box = boundsOf(fresh, ids)!;
    return shiftItems(fresh, ids, x - (box.left + box.right) / 2, y - (box.top + box.bottom) / 2);
  },
};
