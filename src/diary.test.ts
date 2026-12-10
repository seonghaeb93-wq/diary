import { describe, expect, it } from 'vitest';
import { calendarCells, miniCells, CALENDAR } from './calendar/grid';
import holidays from './holidays/KR/2027.json';
import { takeLast } from './store/history';
import { erase } from './tools/eraser';
import type { Item } from './tools/types';

describe('달력 배치', () => {
  it.each([2027, 2028])('%i년의 모든 날짜가 겹치지 않고 달력 안에 들어간다', (year) => {
    for (let month = 1; month <= 12; month++) {
      const cells = calendarCells(year, month);
      expect(cells).toHaveLength(new Date(year, month, 0).getDate());
      expect(new Set(cells.map((c) => `${c.rect.x},${c.rect.y}`)).size).toBe(cells.length);
      for (const { rect } of cells) {
        expect(rect.y + rect.height).toBeLessThanOrEqual(CALENDAR.y + CALENDAR.height + 0.01);
      }
      expect(miniCells(year, month)).toHaveLength(cells.length);
    }
  });

  it('2027년 1월은 31일이 24일 칸의 아래 절반을 쓴다', () => {
    const cells = calendarCells(2027, 1);
    const [d24, d31] = [cells[23], cells[30]];
    expect(d31.rect.x).toBe(d24.rect.x);
    expect(d31.rect.y).toBe(d24.rect.y + d24.rect.height);
    expect(d31.rect.height).toBe(d24.rect.height);
    expect(cells[0].weekday).toBe(5);
  });

  it('윤년 2월', () => {
    expect(calendarCells(2028, 2)).toHaveLength(29);
  });
});

describe('2027년 공휴일', () => {
  // 2027년 월력요항: 일요일을 뺀 계산 대상 24일, 그중 설날·현충일·광복절·개천절이 일요일
  it('월력요항의 일수와 맞는다', () => {
    const dates = Object.keys(holidays);
    expect(dates).toHaveLength(24);
    const sundays = dates.filter((d) => new Date(`${d}T00:00:00`).getDay() === 0);
    expect(sundays).toEqual(['2027-02-07', '2027-06-06', '2027-08-15', '2027-10-03']);
  });
});

describe('지우개와 되돌리기', () => {
  const stroke: Item = {
    type: 'stroke',
    id: 'a',
    tool: 'pen',
    color: '#000',
    size: 4,
    simulatePressure: false,
    points: [
      [0, 0, 0.5],
      [100, 0, 0.5],
    ],
  };

  it('획의 중간을 가로지르면 지운다', () => {
    expect(erase([stroke], [50, -100, 0], [50, 100, 0], 8)).toEqual([]);
    expect(erase([stroke], [50, 40, 0], [60, 40, 0], 8)).toEqual([stroke]);
  });

  it('보이지 않는 영역의 변경은 건드리지 않는다', () => {
    const stack = [
      { id: 'month:2027-01', before: [], after: [stroke] },
      { id: 'month:2027-02', before: [], after: [stroke] },
    ];
    expect(takeLast(stack, ['month:2027-01'])?.id).toBe('month:2027-01');
    expect(stack.map((c) => c.id)).toEqual(['month:2027-02']);
  });
});
