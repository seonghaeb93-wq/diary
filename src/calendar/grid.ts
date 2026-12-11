// 페이지 좌표계는 고정(1600x1000)이다. 저장된 필기 좌표가 여기에 맞춰져 있으므로
// 값을 바꾸면 기존 필기의 위치가 어긋난다.
export const PAGE = { width: 1600, height: 1000 };
export const CALENDAR = { x: 40, y: 140, width: 1140, height: 830 };
export const MINI = { x: 1210, y: 140, width: 350, height: 420 };
export const PANEL = { x: 1210, y: 590, width: 350, height: 380 };

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DayCell {
  date: string; // YYYY-MM-DD
  day: number;
  weekday: number; // 0 = 일요일
  rect: Rect;
}

const pad = (n: number) => String(n).padStart(2, '0');
export const monthKey = (year: number, month: number) => `${year}-${pad(month)}`;
export const dateKey = (year: number, month: number, day: number) => `${monthKey(year, month)}-${pad(day)}`;

const firstWeekday = (year: number, month: number) => new Date(year, month - 1, 1).getDay();
export const daysInMonth = (year: number, month: number) => new Date(year, month, 0).getDate();

/** 큰 달력의 줄 수. 5줄이 기본이고, 6주가 걸리는 달은 6줄 */
export const calendarRows = (year: number, month: number) => Math.max(5, Math.ceil((firstWeekday(year, month) + daysInMonth(year, month)) / 7));

/** 큰 달력: 날짜마다 한 칸 */
export function calendarCells(year: number, month: number): DayCell[] {
  const first = firstWeekday(year, month);
  const width = CALENDAR.width / 7;
  const height = CALENDAR.height / calendarRows(year, month);

  return Array.from({ length: daysInMonth(year, month) }, (_, i) => {
    const index = first + i;
    return {
      date: dateKey(year, month, i + 1),
      day: i + 1,
      weekday: index % 7,
      rect: { x: CALENDAR.x + (index % 7) * width, y: CALENDAR.y + Math.floor(index / 7) * height, width, height },
    };
  });
}

/** 오른쪽 위 한달 일정표: 주마다 한 줄 */
export function miniCells(year: number, month: number): DayCell[] {
  const first = firstWeekday(year, month);
  const days = daysInMonth(year, month);
  const width = MINI.width / 7;
  const height = MINI.height / Math.ceil((first + days) / 7);

  return Array.from({ length: days }, (_, i) => {
    const index = first + i;
    return {
      date: dateKey(year, month, i + 1),
      day: i + 1,
      weekday: index % 7,
      rect: {
        x: MINI.x + (index % 7) * width,
        y: MINI.y + Math.floor(index / 7) * height,
        width,
        height,
      },
    };
  });
}

export function cellAt(cells: DayCell[], x: number, y: number): DayCell | undefined {
  return cells.find(
    ({ rect }) => x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height,
  );
}
