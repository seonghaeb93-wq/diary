import type { Item } from '../tools/types';

export interface Change {
  id: string;
  before: Item[];
  after: Item[];
}

/** 화면에 보이는 영역의 변경만 되돌린다. 안 보이는 달의 필기가 지워지면 안 된다. */
export function takeLast(stack: Change[], visible: string[]): Change | undefined {
  for (let i = stack.length - 1; i >= 0; i--) {
    if (visible.includes(stack[i].id)) return stack.splice(i, 1)[0];
  }
  return undefined;
}

/** 그 영역의 마지막 변경이 after를 만든 것이면 기록에서 빼낸다 */
export function takeExact(stack: Change[], id: string, after: Item[]): Change | undefined {
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i].id === id) return stack[i].after === after ? stack.splice(i, 1)[0] : undefined;
  }
  return undefined;
}
