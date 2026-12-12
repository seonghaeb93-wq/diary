// 작은 노트를 세워 두는 독서대. 대나무 판에 받침 턱이 있고, 옆으로 접으면 꽂아 둔 노트도 함께 들어간다.
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Spot } from '../store/backupFormat';
import { Floating } from './Floating';

const HEIGHT = 94;
/** 노트 한 칸의 폭과, 받침대 안에서 노트가 놓이는 자리. 노트 아래 끝(70px)이 받침의 윗면에 닿는다 */
const SLOT = 64;
const INSET = { x: 3, y: 13 };
/** 칸 수에 맞춘 받침대의 폭. 노트가 늘면 옆으로 길어진다 */
const widthOf = (count: number) => count * SLOT + 4;
const FALLBACK: Spot = { x: 0.003, y: 0.07 };

/** 받침대의 칸들을 작은 노트의 자리(화면 비율)로. 노트는 최대 5권까지라 한 줄로 늘어놓는다 */
export function useSlots(spot: Spot | null, count: number): Spot[] {
  const read = () => ({ width: window.innerWidth, height: window.innerHeight });
  const [screen, setScreen] = useState(read);
  useEffect(() => {
    const update = () => setScreen(read());
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  const at = spot ?? FALLBACK;
  // Floating이 화면 안에 남기는 것과 같은 셈
  const left = Math.min(at.x * screen.width, Math.max(0, screen.width - widthOf(count) - 4));
  const top = Math.min(at.y * screen.height, Math.max(0, screen.height - HEIGHT - 4));
  return Array.from({ length: count }, (_, index) => ({ x: (left + INSET.x + index * SLOT) / screen.width, y: (top + INSET.y) / screen.height }));
}

/** 끌던 것을 놓은 곳이 펼쳐진 받침대 위인지 */
export function onStand({ x, y }: { x: number; y: number }): boolean {
  const rect = document.querySelector('.stand:not(.folded)')?.getBoundingClientRect();
  return !!rect && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

interface Props {
  spot: Spot | null;
  onMove(spot: Spot): void;
  folded: boolean;
  onFold(folded: boolean): void;
  /** 노트 칸의 수 */
  count: number;
}

export function BookStand({ spot, onMove, folded, onFold, count }: Props) {
  const at = spot ?? FALLBACK;
  return (
    <Floating
      // 접으면 화면 왼쪽 끝에 손잡이만 남는다.
      spot={folded ? { x: 0, y: at.y } : at}
      fallback={FALLBACK}
      onMove={(next) => onMove(folded ? { x: at.x, y: next.y } : next)}
      className={folded ? 'stand folded' : 'stand'}
      label="노트 받침대"
      canDrag={(element) => !element.closest('button')}
    >
      {!folded && (
        <div className="stand-board" style={{ width: widthOf(count) }} aria-hidden>
          <div className="stand-ledge">
            <i />
            <i />
          </div>
        </div>
      )}
      <button className="stand-fold" title={folded ? '받침대 펼치기' : '받침대 접기'} aria-label={folded ? '받침대 펼치기' : '받침대 접기'} onClick={() => onFold(!folded)}>
        {folded ? <ChevronRight size={16} aria-hidden /> : <ChevronLeft size={16} aria-hidden />}
      </button>
    </Floating>
  );
}
