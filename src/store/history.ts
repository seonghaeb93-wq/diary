import type { Item } from '../tools/types';

export interface Change {
  id: string;
  before: Item[];
  after: Item[];
  /** 두 칸에 걸친 옮기기처럼 함께 되돌려야 하는 것끼리 같은 번호 */
  group?: number;
}

/** 화면에 보이는 영역의 변경만 되돌린다. 안 보이는 달의 필기가 지워지면 안 된다. */
export function takeLast(stack: Change[], visible: string[]): Change | undefined {
  for (let i = stack.length - 1; i >= 0; i--) {
    if (visible.includes(stack[i].id)) return stack.splice(i, 1)[0];
  }
  return undefined;
}

/** 같은 묶음의 나머지 변경을 기록에서 빼낸다 */
export function takeGroup(stack: Change[], group: number | undefined): Change[] {
  if (group === undefined) return [];
  const taken: Change[] = [];
  for (let i = stack.length - 1; i >= 0; i--) if (stack[i].group === group) taken.push(...stack.splice(i, 1));
  return taken;
}

/** 그 영역의 마지막 변경이 after를 만든 것이면 기록에서 빼낸다 */
export function takeExact(stack: Change[], id: string, after: Item[]): Change | undefined {
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i].id === id) return stack[i].after === after ? stack.splice(i, 1)[0] : undefined;
  }
  return undefined;
}
