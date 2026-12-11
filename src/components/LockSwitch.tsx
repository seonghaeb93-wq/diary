// 그 달의 잠금: 열린 자물쇠 — 얇은 밀대 — 닫힌 자물쇠
import { Lock, LockOpen } from 'lucide-react';

export function LockSwitch({ locked, onChange }: { locked: boolean; onChange(locked: boolean): void }) {
  return (
    <div className="lock-switch">
      <button aria-label="잠금 풀기" aria-pressed={!locked} onClick={() => onChange(false)}>
        <LockOpen size={14} aria-hidden />
      </button>
      <input type="range" aria-label="이 달 잠금" min={0} max={1} step={1} value={locked ? 1 : 0} onChange={(event) => onChange(event.target.value === '1')} />
      <button aria-label="잠그기" aria-pressed={locked} onClick={() => onChange(true)}>
        <Lock size={14} aria-hidden />
      </button>
    </div>
  );
}
