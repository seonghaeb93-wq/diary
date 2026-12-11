import { lunarLabel } from '../calendar/lunar';
import { CALENDAR, MINI, calendarCells, miniCells, monthKey, type DayCell } from '../calendar/grid';
import type { Holidays } from '../holidays';
import type { Theme } from '../themes';

const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

interface Props {
  year: number;
  month: number;
  selected: string | null;
  holidays: Holidays;
  theme: Theme;
  today: string;
  /** 그날의 글이나 꾸미기가 있는 날 */
  written: Set<string>;
  lunar: boolean;
}

export function MonthBackground({ year, month, selected, holidays, theme, today, written, lunar }: Props) {
  const color = (cell: DayCell) =>
    cell.weekday === 0 || holidays[cell.date] ? theme.sunday : cell.weekday === 6 ? theme.saturday : theme.subtext;
  const [, mm] = monthKey(year, month).split('-');

  return (
    <g>
      <text x={40} y={70} fontSize={48} fontWeight={800} fill={theme.accent}>
        {MONTHS[month - 1]}. {mm}
      </text>

      {WEEKDAYS.map((name, i) => (
        <text
          key={name}
          x={CALENDAR.x + (i + 0.5) * (CALENDAR.width / 7)}
          y={CALENDAR.y - 14}
          fontSize={15}
          textAnchor="middle"
          fill={i === 0 ? theme.sunday : theme.text}
        >
          {name}
        </text>
      ))}
      {Array.from({ length: 35 }, (_, i) => (
        <rect
          key={i}
          x={CALENDAR.x + (i % 7) * (CALENDAR.width / 7)}
          y={CALENDAR.y + Math.floor(i / 7) * (CALENDAR.height / 5)}
          width={CALENDAR.width / 7}
          height={CALENDAR.height / 5}
          fill="none"
          stroke={theme.line}
        />
      ))}
      {calendarCells(year, month).map((cell) => (
        <g key={cell.date}>
          {/* 6주째 칸의 가운데 선 */}
          {cell.rect.height < CALENDAR.height / 5 && (
            <rect {...cell.rect} fill="none" stroke={theme.line} />
          )}
          {cell.date === selected && (
            <rect {...cell.rect} fill={theme.accent} fillOpacity={0.07} stroke={theme.accent} strokeWidth={2} />
          )}
          {cell.date === today && <circle cx={cell.rect.x + 18} cy={cell.rect.y + 16} r={14} fill={theme.accent} />}
          <text x={cell.rect.x + 18} y={cell.rect.y + 22} fontSize={17} textAnchor="middle" fill={cell.date === today ? '#fff' : color(cell)}>
            {cell.day}
          </text>
          {written.has(cell.date) && <circle cx={cell.rect.x + cell.rect.width - 11} cy={cell.rect.y + 12} r={4} fill={theme.accent} />}
          {lunar && (
            <text x={cell.rect.x + cell.rect.width - 6} y={cell.rect.y + cell.rect.height - 7} fontSize={11} textAnchor="end" fill={theme.subtext}>
              {lunarLabel(cell.date)}
            </text>
          )}
          {holidays[cell.date] && (
            <text x={cell.rect.x + 34} y={cell.rect.y + 21} fontSize={13} fill={theme.sunday}>
              {holidays[cell.date]}
            </text>
          )}
        </g>
      ))}

      <text x={MINI.x} y={MINI.y - 14} fontSize={15} fill={theme.text}>
        MONTHLY PLAN {mm} / {year}
      </text>
      <rect {...MINI} fill="none" stroke={theme.line} />
      {miniCells(year, month).map((cell) => (
        <g key={cell.date}>
          <rect {...cell.rect} fill="none" stroke={theme.line} />
          <line
            x1={cell.rect.x}
            x2={cell.rect.x + cell.rect.width}
            y1={cell.rect.y + 22}
            y2={cell.rect.y + 22}
            stroke={theme.line}
          />
          {cell.date === selected && (
            <rect x={cell.rect.x} y={cell.rect.y} width={cell.rect.width} height={22} fill={theme.accent} fillOpacity={0.18} />
          )}
          {cell.date === today && <circle cx={cell.rect.x + cell.rect.width / 2} cy={cell.rect.y + 11} r={10} fill={theme.accent} />}
          <text x={cell.rect.x + cell.rect.width / 2} y={cell.rect.y + 16} fontSize={13} textAnchor="middle" fill={cell.date === today ? '#fff' : color(cell)}>
            {cell.day}
          </text>
          {written.has(cell.date) && <circle cx={cell.rect.x + cell.rect.width - 7} cy={cell.rect.y + 7} r={3} fill={theme.accent} />}
        </g>
      ))}
    </g>
  );
}
