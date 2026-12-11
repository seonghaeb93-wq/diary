import { useState } from 'react';
import { monthKey } from '../calendar/grid';

/** 평소에는 지금 달만 동그라미로 보이고, 누르면 1~12월이 펼쳐진다. */
export function MonthPicker({ year, month }: { year: number; month: number }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="month-picker">
      <button className="current" aria-label={`${month}월, 다른 달 고르기`} aria-expanded={open} onClick={() => setOpen(!open)}>
        {month}월
      </button>
      {open && (
        <>
          <div className="backdrop" onClick={() => setOpen(false)} />
          <nav aria-label="월 선택">
            {Array.from({ length: 12 }, (_, i) => (
              <a
                key={i}
                href={`#${monthKey(year, i + 1)}`}
                aria-current={month === i + 1 ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                {i + 1}월
              </a>
            ))}
          </nav>
        </>
      )}
    </div>
  );
}
