// 책 한 권이 닫히고, 펼쳐지고, 넘어가는 동작. 스티커북처럼 8공 책 모양을 쓰는 곳이 함께 쓴다.
import { gestureRecent } from '../../ink/input';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { clonePage, closeCover, coverWith, finishFlip, flip, openCover } from '../flip';

/** 작은 아이콘 → 닫힌 책 → 펼침. mini는 펼친 채로 작게 */
export type View = 'icon' | 'shut' | 'open' | 'mini';

/** 이만큼(px) 옆으로 밀면 넘긴다. 빠르게 튕기면 더 짧아도 된다. */
const SWIPE = 45;
const QUICK_SWIPE = 28;
/** 이보다 짧게(ms) 왼쪽으로 튕기면 표지를 넘긴다. 더 길면 책을 옮긴 것이다. */
export const FLICK = 250;

function loadView(key: string): { view: View; spread: number } {
  try {
    const { view, spread } = JSON.parse(localStorage.getItem(key) ?? '{}');
    return { view: ['shut', 'open', 'mini'].includes(view) ? view : 'icon', spread: Number.isInteger(spread) && spread > 0 ? spread : 0 };
  } catch {
    return { view: 'icon', spread: 0 };
  }
}

interface Options {
  /** 펼친 모습과 보던 장을 저장하는 이름 */
  storageKey: string;
  /** 장(한 쪽)의 수 */
  count: number;
  /** 꾹 눌러 들고 있는 것이 있으면 true. 그동안은 넘기지 않는다. */
  held: RefObject<boolean>;
  /** 끌어서 쓰는 것을 가리키는 선택자. 책 밖으로 끌어낸 것은 넘기기가 아니다. */
  grab: string;
  /** 장이 바뀔 때 부른다 */
  onLeave?(): void;
  /** true를 돌려주면 이 누름은 밀어 넘기기가 아니다(필기 칸처럼 직접 쓰는 곳) */
  noSwipe?(event: React.PointerEvent): boolean;
}

export function useBook({ storageKey, count, held, grab, onLeave, noSwipe }: Options) {
  const [saved] = useState(() => loadView(storageKey));
  const [view, setView] = useState<View>(saved.view);
  const open = view === 'open' || view === 'mini';
  const [spread, setSpread] = useState(saved.spread);
  // 새로고침해도 펼친 모습과 보던 장이 그대로다.
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ view, spread }));
    } catch (cause) {
      console.warn('책 모습을 저장하지 못했습니다.', cause);
    }
  }, [view, spread]);

  const body = useRef<HTMLDivElement>(null);
  const lifting = useRef<HTMLElement | null>(null);
  const pressed = useRef<{ x: number; y: number; time: number } | null>(null);
  /** 튕겨 넘긴 것은 옮기기가 아니다 */
  const flicked = useRef(false);
  const openBook = (element: HTMLElement) => {
    lifting.current = clonePage(element);
    setView('open');
  };
  /** 손으로 덮는 중인 펼친 책의 모습 */
  const closing = useRef<{ copy: HTMLElement; width: number; height: number } | null>(null);
  const shutCover = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const from = closing.current;
    closing.current = null;
    const face = shutCover.current;
    if (view === 'shut' && from && face) closeCover(face, from.copy, from.width, from.height);
  }, [view]);
  useLayoutEffect(() => {
    const face = lifting.current;
    if (view !== 'open' || !face || !body.current) return;
    lifting.current = null;
    openCover(body.current, face);
  }, [view]);


  const spreads = Math.ceil(count / 2);
  const shown = Math.min(spread, spreads - 1);

  useEffect(() => {
    if (view === 'icon') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setView('icon');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view]);

  const paper = useRef<HTMLDivElement>(null);
  const leaving = useRef<{ copy: HTMLElement; direction: number } | null>(null);
  const turnTo = (next: number) => {
    if (next < 0 || next >= spreads || next === shown) return;
    onLeave?.();
    finishFlip();
    const copy = clonePage(paper.current!);
    coverWith(copy, paper.current!);
    leaving.current = { copy, direction: Math.sign(next - shown) };
    setSpread(next);
  };
  useLayoutEffect(() => {
    const turning = leaving.current;
    if (!turning) return;
    leaving.current = null;
    requestAnimationFrame(() => paper.current && flip(turning.copy, paper.current, turning.direction));
  }, [spread]);

  /**
   * 펼친 장 위에서 옆으로 밀면 넘긴다. 첫 장에서 오른쪽으로 밀면 큰 표지로 덮는다. 끝 장에서 더 밀어도 그대로 있다.
   * 책 밖에 놓으면 스티커 끌어다 붙이기다.
   */
  const swipe = (event: React.PointerEvent) => {
    const target = event.target as Element;
    if (!target.closest(grab)) held.current = false;
    // 링은 책을 잡아 옮기는 곳이다.
    if (target.closest('.rings') || noSwipe?.(event)) return;
    const fromSticker = !!target.closest(grab);
    const { pointerId, clientX, clientY, timeStamp } = event;
    // 브라우저가 중간에 가로채도(pointercancel) 마지막 자리로 판단한다.
    const last = { x: clientX, y: clientY };
    const move = (next: PointerEvent) => {
      if (next.pointerId === pointerId) Object.assign(last, { x: next.clientX, y: next.clientY });
    };
    const end = (next: PointerEvent) => {
      if (next.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      if (next.type === 'pointerup') move(next);
      // 꾹 눌러 옮기는 중이면 넘기지 않는다.
      if (held.current) return;
      // 두 손가락 확대를 한 것은 넘기기가 아니다.
      if (gestureRecent()) return;
      const bounds = paper.current?.getBoundingClientRect();
      if (!bounds) return;
      const [dx, dy] = [last.x - clientX, last.y - clientY];
      const within = last.x >= bounds.left && last.x <= bounds.right && last.y >= bounds.top && last.y <= bounds.bottom;
      const need = next.timeStamp - timeStamp < FLICK ? QUICK_SWIPE : SWIPE;
      // 스티커를 책 밖으로 끌어낸 것은 붙이기다.
      if ((fromSticker && !within) || Math.abs(dx) < need || Math.abs(dx) < Math.abs(dy) * 1.1) return;
      const turned = shown + (dx < 0 ? 1 : -1);
      // 끝 장에서 더 미는 것은 아무 일도 없다.
      if (turned >= spreads) return;
      if (turned < 0) {
        finishFlip();
        onLeave?.();
        // 첫 장에서 덮을 때는 책장처럼 넘어와 표지가 된다.
        const open = body.current;
        if (open) closing.current = { copy: clonePage(open), width: open.offsetWidth, height: open.offsetHeight };
        setView('shut');
      } else turnTo(turned);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  const openAt = (page: number) => {
    setSpread(Math.floor(page / 2));
    setView('open');
  };

  /** 목록에서 고른 장으로 바로 간다 */
  const goTo = (next: number) => {
    onLeave?.();
    setSpread(next);
  };

  return { view, setView, open, spread, setSpread, spreads, shown, body, paper, shutCover, pressed, flicked, openBook, turnTo, swipe, openAt, goTo };
}

export type BookState = ReturnType<typeof useBook>;
