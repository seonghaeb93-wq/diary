// 마스킹 테이프 걸이. 나무 막대에 롤이 걸려 있고, 고르면 끝이 살짝 풀려 나온다.
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { TAPES, TapePattern, type TapeStyle } from '../decor/tapes';
import type { Spot } from '../store/backupFormat';
import { Floating } from './Floating';

function Roll({ tape, active }: { tape: TapeStyle; active: boolean }) {
  const id = `rack-${tape.id}`;
  return (
    <svg viewBox="0 0 52 52" width={38} height={38} aria-hidden>
      <defs>
        <TapePattern id={id} tape={tape} />
      </defs>
      <circle cx={26} cy={27} r={23} fill="#000" opacity={0.12} />
      <circle cx={25} cy={25} r={23} fill={`url(#${id})`} stroke="#0000001f" />
      {active && <path d="M25 40h26l-4 4l4 4H25Z" fill={`url(#${id})`} stroke="#0000001f" />}
      <circle cx={25} cy={25} r={11} fill="#d8bd92" stroke="#b5976b" strokeWidth={2} />
      <circle cx={25} cy={25} r={5} fill="#8b6a45" />
      <path d="M8 18a19 19 0 0 1 13-11" stroke="#fff" strokeWidth={3} opacity={0.6} fill="none" strokeLinecap="round" />
    </svg>
  );
}

interface Props {
  spot: Spot | null;
  onMove(spot: Spot): void;
  /** 붙이는 중인 무늬 */
  active: string | null;
  onPick(id: string | null): void;
}

/** 화면 아래에 눕혀 둔 상태 */
export const isDocked = (spot: Spot | null) => spot?.y === 1;

export function TapeRack({ spot, onMove, active, onPick }: Props) {
  const [open, setOpen] = useState(() => window.innerWidth > 900);
  const flat = isDocked(spot);

  return (
    <Floating spot={spot} fallback={{ x: 0.003, y: 0.23 }} onMove={onMove} className={flat ? 'rack flat' : 'rack'} label="마스킹 테이프 걸이">
      <button className="rack-top" aria-expanded={open} onClick={() => setOpen(!open)}>
        테이프 {open ? <ChevronUp size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}
      </button>
      {open && (
        <div className="rack-rolls">
          {TAPES.map((tape) => (
            <button
              key={tape.id}
              title={tape.name}
              aria-label={`${tape.name} 테이프`}
              aria-pressed={tape.id === active}
              onClick={() => onPick(tape.id === active ? null : tape.id)}
            >
              <Roll tape={tape} active={tape.id === active} />
            </button>
          ))}
        </div>
      )}
    </Floating>
  );
}
