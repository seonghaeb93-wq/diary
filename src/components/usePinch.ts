// 떠 있는 책을 두 손가락으로 벌려 확대하고 옮긴다. 줄이는 것은 원래 크기까지만.
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { markGesture, penRecent } from '../ink/input';
import { HOME, clampView, zoomAt, type View } from '../ink/view';

/** 원래 크기의 몇 배까지 */
const MOST = 4;

type Spot = { x: number; y: number };

export interface Pinch {
  view: View;
  /** 손을 뗀 뒤의 배율. 필기를 이 해상도로 다시 그린다 */
  settled: number;
  /** 책을 누를 때마다 알려 준다 */
  down(event: ReactPointerEvent<HTMLElement>): void;
}

export function usePinch(on: boolean): Pinch {
  const [view, setView] = useState<View>(HOME);
  const [settled, setSettled] = useState(1);
  const current = useRef(view);
  const fingers = useRef(new Map<number, Spot>());
  const box = useRef<HTMLElement | null>(null);
  const start = useRef<{ view: View; middle: Spot; spread: number; center: Spot } | null>(null);

  const reset = useCallback(() => {
    fingers.current.clear();
    start.current = null;
    current.current = HOME;
    setView(HOME);
    setSettled(1);
  }, []);

  // 덮거나 작게 하면 원래 크기로
  useEffect(() => {
    if (!on) reset();
  }, [on, reset]);

  const measure = () => {
    const [a, b = a] = [...fingers.current.values()];
    return { middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, spread: Math.hypot(a.x - b.x, a.y - b.y) };
  };

  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (!fingers.current.has(event.pointerId)) return;
      fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const from = start.current;
      if (!from || fingers.current.size < 2) return;
      markGesture();
      const now = measure();
      const relative = (spot: Spot) => ({ x: spot.x - from.center.x, y: spot.y - from.center.y });
      const factor = Math.min(MOST / from.view.scale, from.spread > 0 ? now.spread / from.spread : 1);
      const element = box.current!;
      const size = { width: element.offsetWidth, height: element.offsetHeight };
      // 확대한 책은 가장자리가 화면 한가운데에 올 때까지 끌 수 있다.
      const middle = { x: window.innerWidth / 2 - from.center.x, y: window.innerHeight / 2 - from.center.y };
      current.current = clampView(zoomAt(from.view, factor, relative(from.middle), relative(now.middle)), size, size, { left: middle.x, right: middle.x, top: middle.y, bottom: middle.y });
      setView(current.current);
    };
    const up = (event: PointerEvent) => {
      if (!fingers.current.delete(event.pointerId) || !start.current) return;
      markGesture();
      if (fingers.current.size < 2) {
        start.current = null;
        setSettled(current.current.scale);
      }
    };
    const pen = (event: PointerEvent) => {
      if (event.pointerType !== 'pen') return;
      fingers.current.clear();
      start.current = null;
    };
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
    window.addEventListener('pointerdown', pen, true);
    return () => {
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
      window.removeEventListener('pointerdown', pen, true);
    };
  }, []);

  const down = (event: ReactPointerEvent<HTMLElement>) => {
    // 손바닥은 빼고 손가락만
    if (!on || event.pointerType !== 'touch' || penRecent()) return;
    // 첫 손가락이 닿으면 앞서 놓친 손가락은 잊는다.
    if (event.isPrimary) fingers.current.clear();
    box.current = event.currentTarget;
    fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.current.size !== 2) return;
    markGesture();
    const rect = box.current.getBoundingClientRect();
    const center = { x: rect.left + rect.width / 2 - current.current.x, y: rect.top + rect.height / 2 - current.current.y };
    start.current = { view: current.current, ...measure(), center };
  };

  return { view, settled, down };
}
