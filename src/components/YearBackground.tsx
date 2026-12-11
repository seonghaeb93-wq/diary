import { yearBlocks } from '../calendar/year';
import type { Holidays } from '../holidays';
import type { Theme } from '../themes';

interface Props {
  year: number;
  holidays: Holidays;
  theme: Theme;
  today: string;
  /** 글이나 꾸미기가 있는 날 */
  written: Set<string>;
}

export function YearBackground({ year, holidays, theme, today, written }: Props) {
  return (
    <g>
      {/* 왼쪽 장: 올해 하고 싶은 것 */}
      <text x={60} y={130} fontSize={96} fontWeight={800} fill={theme.accent}>
        {year}
      </text>
      <text x={64} y={200} fontSize={22} fill={theme.text}>
        올해 하고 싶은 것
      </text>
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i}>
          <circle cx={74} cy={263 + i * 60} r={9} fill="none" stroke={theme.accent} strokeWidth={2} />
          <line x1={60} x2={740} y1={286 + i * 60} y2={286 + i * 60} stroke={theme.line} />
        </g>
      ))}

      {/* 오른쪽 장: 1년 달력 */}
      <text x={850} y={90} fontSize={30} fontWeight={800} fill={theme.text}>
        YEARLY CALENDAR
      </text>
      {yearBlocks(year).map(({ month, rect, days }) => (
        <g key={month}>
          <text x={rect.x + 18} y={rect.y + 26} fontSize={22} fontWeight={800} fill={theme.accent}>
            {month}월
          </text>
          {days.map((cell) => {
            const x = cell.rect.x + cell.rect.width / 2;
            const y = cell.rect.y + 19;
            const color = cell.weekday === 0 || holidays[cell.date] ? theme.sunday : cell.weekday === 6 ? theme.saturday : theme.subtext;
            return (
              <g key={cell.date}>
                {cell.date === today && <circle cx={x} cy={y - 5} r={13} fill={theme.accent} />}
                <text x={x} y={y} fontSize={15} textAnchor="middle" fill={cell.date === today ? '#fff' : color}>
                  {cell.day}
                </text>
                {written.has(cell.date) && <circle cx={x} cy={y + 5} r={2.5} fill={theme.accent} />}
              </g>
            );
          })}
        </g>
      ))}
    </g>
  );
}
