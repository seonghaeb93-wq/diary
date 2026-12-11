// 책의 장 번호. 0 = 표지, 1 = 1년 달력, 2~13 = 1~12월
import { monthKey } from './calendar/grid';

export const LAST_LEAF = 13;
export const monthOf = (leaf: number) => leaf - 1;
export const leafOfMonth = (month: number) => month + 1;
export const leafName = (leaf: number) => (leaf === 0 ? '표지' : leaf === 1 ? '연간' : `${monthOf(leaf)}월`);
export const leafHash = (year: number, leaf: number) => (leaf === 0 ? '#cover' : leaf === 1 ? '#year' : `#${monthKey(year, monthOf(leaf))}`);

/** 주소에 장이 없으면 표지부터 */
export function leafFromHash(hash: string): number {
  if (hash === '#year') return 1;
  const month = Number(hash.match(/^#\d{4}-(\d{2})$/)?.[1] ?? 0);
  return month >= 1 && month <= 12 ? leafOfMonth(month) : 0;
}
