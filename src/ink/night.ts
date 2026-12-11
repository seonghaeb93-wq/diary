// 어두운 속지에서는 기본 검정 잉크를 흰색으로 보여 준다.
// 저장하는 색은 그대로라, 속지 색을 바꿔도 쓴 것이 사라지지 않는다.

/** 이름으로 고르는 속지 색. ''은 테마의 기본(흰색) */
const SHEETS: Record<string, string> = { dark: '#2b2b31', gray: '#d6d6da' };

/** 속지 설정(''·'dark'·'gray'·'#rrggbb')의 색. 기본이면 ''. */
export const sheetColor = (sheet: string) => SHEETS[sheet] ?? (sheet.startsWith('#') ? sheet : '');

export function isDarkSheet(sheet: string): boolean {
  const color = sheetColor(sheet);
  if (!color) return false;
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
}

export const INK = '#2b2b2b';
export const NIGHT_INK = '#f4f4f4';

export const inkFor = (color: string, night: boolean) => (night && color.slice(0, 7).toLowerCase() === INK ? NIGHT_INK + color.slice(7) : color);
