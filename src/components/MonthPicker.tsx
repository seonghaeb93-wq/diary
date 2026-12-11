import { useState } from 'react';
import { leafHash, leafName } from '../book';

/** 평소에는 지금 펼친 곳만 동그라미로 보이고, 누르면 표지·연간·1~12월이 펼쳐진다. */
export function MonthPicker({ year, leaf }: { year: number; leaf: number }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="month-picker">
      <button className="current" aria-label={`${leafName(leaf)}, 다른 장 고르기`} aria-expanded={open} onClick={() => setOpen(!open)}>
        {leafName(leaf)}
      </button>
      {open && (
        <>
          <div className="backdrop" onClick={() => setOpen(false)} />
          <nav aria-label="장 선택">
            {Array.from({ length: 14 }, (_, i) => (
              <a key={i} href={leafHash(year, i)} aria-current={leaf === i ? 'page' : undefined} onClick={() => setOpen(false)}>
                {leafName(i)}
              </a>
            ))}
          </nav>
        </>
      )}
    </div>
  );
}
