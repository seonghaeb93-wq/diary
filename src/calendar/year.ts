// 1년 달력의 칸 배치. 펼친 페이지(1600×1000)의 오른쪽 장에 3×4로 놓는다.
import { dateKey, daysInMonth, type DayCell, type Rect } from './grid';

export const YEAR_AREA = { x: 836, y: 130, width: 728, height: 840 };

export interface MonthBlock {
  month: number;
  rect: Rect;
  days: DayCell[];
}

export function yearBlocks(year: number): MonthBlock[] {
  const width = YEAR_AREA.width / 3;
  const height = YEAR_AREA.height / 4;
  return Array.from({ length: 12 }, (_, i) => {
    const month = i + 1;
    const rect = { x: YEAR_AREA.x + (i % 3) * width, y: YEAR_AREA.y + Math.floor(i / 3) * height, width, height };
    const first = new Date(year, i, 1).getDay();
    const days = Array.from({ length: daysInMonth(year, month) }, (_, d) => {
      const index = first + d;
      return {
        date: dateKey(year, month, d + 1),
        day: d + 1,
        weekday: index % 7,
        rect: { x: rect.x + 14 + (index % 7) * 31, y: rect.y + 48 + Math.floor(index / 7) * 26, width: 31, height: 26 },
      };
    });
    return { month, rect, days };
  });
}

export const monthAt = (blocks: MonthBlock[], x: number, y: number) =>
  blocks.find(({ rect }) => x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height)?.month;
