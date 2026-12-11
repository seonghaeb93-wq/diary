import { useCallback, useEffect, useRef, useState } from 'react';
import { markGesture, markPen, penRecent } from '../ink/input';
import { HOME, clampView, zoomAt, type View } from '../ink/view';

type Spot = { x: number; y: number };

/** 두 손가락 확대·이동, 확대한 상태의 한 손가락 이동, PC의 Ctrl+휠 */
export function useZoom() {
  const stage = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(HOME);
  /** 손을 뗀 뒤의 배율. 필기를 이 해상도로 다시 그린다. */
  const [settled, setSettled] = useState(1);
  const current = useRef(view);

  const apply = useCallback((next: View) => {
    const box = stage.current!;
    const sheet = page.current!;
    current.current = clampView(
      next,
      { width: sheet.offsetWidth, height: sheet.offsetHeight },
      { width: box.clientWidth, height: box.clientHeight },
    );
    setView(current.current);
  }, []);

  const reset = useCallback(() => {
    current.current = HOME;
    setView(HOME);
    setSettled(1);
  }, []);

  useEffect(() => {
    const box = stage.current!;
    const fingers = new Map<number, Spot>();
    let start: { view: View; middle: Spot; spread: number; engaged: boolean } | null = null;
    let timer = 0;

    const spot = (event: { clientX: number; clientY: number }): Spot => {
      const bounds = box.getBoundingClientRect();
      return { x: event.clientX - bounds.left - bounds.width / 2, y: event.clientY - bounds.top - bounds.height / 2 };
    };
    const measure = () => {
      const [a, b = a] = [...fingers.values()];
      return { middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, spread: Math.hypot(a.x - b.x, a.y - b.y) };
    };
    // 손가락 수가 바뀔 때마다 기준점을 다시 잡아 화면이 튀지 않게 한다.
    const rebase = (engaged: boolean) => {
      start = fingers.size ? { view: current.current, ...measure(), engaged } : null;
    };

    const down = (event: PointerEvent) => {
      if (event.pointerType !== 'touch' || penRecent()) return;
      fingers.set(event.pointerId, spot(event));
      rebase(fingers.size > 1);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'pen') {
        // 펜이 가까이 오면 손바닥일 수 있는 접촉은 모두 버린다.
        markPen();
        fingers.clear();
        start = null;
        return;
      }
      if (!fingers.has(event.pointerId) || !start) return;
      fingers.set(event.pointerId, spot(event));
      const now = measure();
      if (!start.engaged) {
        const moved = Math.hypot(now.middle.x - start.middle.x, now.middle.y - start.middle.y);
        if (start.view.scale === 1 || moved <= 10) return;
        start.engaged = true;
      }
      markGesture();
      const factor = fingers.size > 1 && start.spread > 0 ? now.spread / start.spread : 1;
      apply(zoomAt(start.view, factor, start.middle, now.middle));
    };
    const up = (event: PointerEvent) => {
      if (!fingers.delete(event.pointerId)) return;
      const engaged = start?.engaged ?? false;
      if (engaged) {
        markGesture();
        setSettled(current.current.scale);
      }
      rebase(engaged);
    };
    const penDown = (event: PointerEvent) => {
      if (event.pointerType !== 'pen') return;
      markPen();
      fingers.clear();
      start = null;
    };
    const wheel = (event: WheelEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const at = spot(event);
      apply(zoomAt(current.current, Math.exp(-event.deltaY / 300), at, at));
      clearTimeout(timer);
      timer = window.setTimeout(() => setSettled(current.current.scale), 200);
    };
    const resize = () => apply(current.current);

    box.addEventListener('pointerdown', down);
    box.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('pointerdown', penDown, true);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('resize', resize);
    return () => {
      clearTimeout(timer);
      box.removeEventListener('pointerdown', down);
      box.removeEventListener('wheel', wheel);
      window.removeEventListener('pointerdown', penDown, true);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('resize', resize);
    };
  }, [apply]);

  return { stage, page, view, settled, reset };
}
