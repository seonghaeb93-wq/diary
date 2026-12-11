// 도구 모음의 색: 옆으로 밀면 기본색과 저장한 색이 바뀐다. 아래 점이 지금 어느 쪽인지 알려 준다.
import { Plus } from 'lucide-react';
import { useRef, useState, useSyncExternalStore, type PointerEvent } from 'react';
import { inkFor, isDarkSheet } from '../ink/night';
import { penColors, SLOTS } from '../store/penColors';
import { prefs } from '../store/prefs';

const NAMES = ['기본색', '내 색'];

export function Palette({ palette, color, onColor }: { palette: string[]; color: string; onColor(color: string): void }) {
  useSyncExternalStore(penColors.subscribe, penColors.raw);
  const saved = penColors.load();
  const [page, setPage] = useState(0);
  /** 민 뒤에 따라오는 누름은 색 고르기가 아니다 */
  const swiped = useRef(false);

  function down(event: PointerEvent) {
    const { pointerId, clientX } = event;
    swiped.current = false;
    const move = (next: globalThis.PointerEvent) => {
      if (next.pointerId !== pointerId || swiped.current || Math.abs(next.clientX - clientX) < 24) return;
      swiped.current = true;
      setPage(next.clientX < clientX ? 1 : 0);
    };
    const end = (next: globalThis.PointerEvent) => {
      if (next.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  const swatch = (option: string, key: string | number, name = `색 ${option}`) => (
    <button key={key} aria-label={name} aria-pressed={option === color} onClick={() => onColor(option)}>
      <span className="dot" style={{ width: 18, height: 18, background: inkFor(option, isDarkSheet(prefs.get().sheet)) }} />
    </button>
  );

  return (
    <div className="palette" style={{ width: Math.max(palette.length, SLOTS) * 38 - 2 }} onPointerDown={down} onClickCapture={(event) => swiped.current && event.detail > 0 && event.stopPropagation()}>
      <div className="palette-window">
        <div className="palette-pages" style={{ transform: `translateX(${-page * 100}%)` }}>
          <div inert={page !== 0}>{palette.map((option) => swatch(option, option))}</div>
          <div inert={page !== 1}>
            {saved.map((slot, i) =>
              slot ? (
                swatch(slot, i, `저장한 색 ${slot}`)
              ) : (
                <button key={i} aria-label="지금 색 저장" className="empty" onClick={() => penColors.save(saved.map((old, at) => (at === i ? color : old)))}>
                  <Plus size={14} aria-hidden />
                </button>
              ),
            )}
          </div>
        </div>
      </div>
      <div className="palette-dots">
        {NAMES.map((name, i) => (
          <button key={name} aria-label={name} aria-pressed={page === i} onClick={() => setPage(i)} />
        ))}
      </div>
    </div>
  );
}
