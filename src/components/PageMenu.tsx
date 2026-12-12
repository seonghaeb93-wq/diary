// 스티커 다이어리의 장 고르기. 기본은 아래로 열리고, 아래에 자리가 없을 때만 위로 연다.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

const ROW = 34;
const MOST = 300;

export function PageMenu({ value, labels, onChange, rows }: { value: number; labels: string[]; onChange(next: number): void; rows?: number }) {
  const [at, setAt] = useState<React.CSSProperties | null>(null);

  useEffect(() => {
    if (!at) return;
    const close = (event: Event) => {
      if (!(event.target as Element).closest?.('.jump, .jump-list')) setAt(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAt(null);
    };
    window.addEventListener('pointerdown', close, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', close, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [at]);

  const open = (event: React.MouseEvent) => {
    if (at) {
      setAt(null);
      return;
    }
    const button = event.currentTarget.getBoundingClientRect();
    const want = Math.min(MOST, Math.min(labels.length, rows ?? labels.length) * ROW + 8);
    const below = window.innerHeight - button.bottom - 8;
    // 아래에 몇 줄이라도 넉넉히 보이면 아래로
    const down = below >= Math.min(want, ROW * 4);
    const width = Math.min(260, window.innerWidth - 16);
    const left = Math.max(8, Math.min(window.innerWidth - width - 8, button.left + button.width / 2 - width / 2));
    setAt({
      left,
      width,
      maxHeight: Math.min(want, down ? below : button.top - 8),
      ...(down ? { top: button.bottom + 4 } : { bottom: window.innerHeight - button.top + 4 }),
    });
  };

  return (
    <>
      <button className="jump" aria-label="장 고르기" aria-haspopup="listbox" aria-expanded={!!at} onClick={open}>
        {labels[value]} ▾
      </button>
      {at &&
        createPortal(
          <div
            className="jump-list"
            role="listbox"
            aria-label="장 목록"
            style={at}
            // 목록에서 일어난 일이 뒤의 스티커북으로 새지 않게 한다.
            onPointerDown={(event) => event.stopPropagation()}
            ref={(list) => list?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })}
          >
            {labels.map((label, i) => (
              <button
                key={i}
                role="option"
                aria-selected={i === value}
                onClick={() => {
                  setAt(null);
                  onChange(i);
                }}
              >
                {label}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
