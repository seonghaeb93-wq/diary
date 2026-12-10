import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { render } from '../ink/render';
import { store } from '../store/surfaces';
import { eraser } from '../tools';
import type { Item, Point, PointerTool, ToolSession } from '../tools/types';

export interface Brush {
  tool: PointerTool;
  color: string;
  size: number;
  eraserSize: number;
  mouseWrites: boolean;
}

interface Props {
  id: string;
  width: number;
  height: number;
  brush: Brush;
  /** 손가락(또는 마우스 클릭)으로 누른 위치 */
  onTap?(x: number, y: number): void;
  /** 마우스로 쓰는 중에도 클릭을 선택으로 처리할 곳(날짜 숫자) */
  isTapZone?(x: number, y: number): boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

let lastPenTime = 0;

export function InkSurface({ id, width, height, brush, onTap, isTapZone, className, style, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const inkCanvas = useRef<HTMLCanvasElement>(null);
  const liveCanvas = useRef<HTMLCanvasElement>(null);
  const [pixels, setPixels] = useState({ width: 0, height: 0 });
  const [draft, setDraft] = useState<Item[] | null>(null);
  const writing = useRef<{ pointerId: number; session: ToolSession } | null>(null);
  const tap = useRef<{ pointerId: number; x: number; y: number; time: number } | null>(null);

  useSyncExternalStore(store.subscribe, store.version);
  const items = store.items(id);

  useEffect(() => store.load(id), [id]);

  // 쓰는 도중에 영역이 바뀌거나 닫혀도 획을 잃지 않는다.
  useEffect(
    () => () => {
      writing.current?.session.end();
      writing.current = null;
    },
    [id],
  );

  useLayoutEffect(() => {
    const element = box.current!;
    const measure = () => {
      const ratio = window.devicePixelRatio || 1;
      setPixels({ width: Math.round(element.clientWidth * ratio), height: Math.round(element.clientHeight * ratio) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    render(inkCanvas.current!, draft ?? items ?? [], width);
  }, [draft, items, pixels, width]);

  function toPoint(event: { clientX: number; clientY: number; pressure: number }): Point {
    const bounds = box.current!.getBoundingClientRect();
    const round = (n: number) => Math.round(n * 10) / 10;
    return [
      round(((event.clientX - bounds.left) / bounds.width) * width),
      round(((event.clientY - bounds.top) / bounds.height) * height),
      Math.round(event.pressure * 1000) / 1000,
    ];
  }

  function onPointerDown(event: React.PointerEvent) {
    const point = toPoint(event);
    const { pointerType } = event;
    if (pointerType === 'pen') lastPenTime = performance.now();

    const writes =
      pointerType === 'pen' ||
      (pointerType === 'mouse' && brush.mouseWrites && event.button === 0 && !isTapZone?.(point[0], point[1]));

    if (!writes) {
      tap.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now() };
      return;
    }
    if (writing.current || !items) return;

    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    tap.current = null;

    // S펜 버튼(또는 지우개 끝)을 누른 채 쓰면 지우개
    const penButton = pointerType === 'pen' && (event.buttons & (2 | 32)) !== 0;
    const tool = penButton ? eraser : brush.tool;
    const session = tool.start(
      {
        items,
        color: brush.color,
        size: tool === eraser ? brush.eraserSize : brush.size,
        simulatePressure: pointerType !== 'pen',
        preview: (item) => render(liveCanvas.current!, item ? [item] : [], width),
        draft: setDraft,
        commit: (next) => store.commit(id, next),
      },
      point,
    );
    writing.current = { pointerId: event.pointerId, session };
  }

  function onPointerMove(event: React.PointerEvent) {
    if (writing.current?.pointerId !== event.pointerId) return;
    lastPenTime = event.pointerType === 'pen' ? performance.now() : lastPenTime;
    const native = event.nativeEvent;
    const coalesced = native.getCoalescedEvents?.() ?? [];
    writing.current.session.move((coalesced.length ? coalesced : [native]).map(toPoint));
  }

  function onPointerEnd(event: React.PointerEvent) {
    if (writing.current?.pointerId === event.pointerId) {
      writing.current.session.end();
      writing.current = null;
      return;
    }
    const start = tap.current;
    if (start?.pointerId !== event.pointerId) return;
    tap.current = null;

    // 손바닥이 닿은 것을 누르기로 보지 않는다.
    const palm = event.pointerType === 'touch' && performance.now() - lastPenTime < 600;
    const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10;
    if (event.type !== 'pointerup' || palm || moved || performance.now() - start.time > 500) return;
    const [x, y] = toPoint(event);
    onTap?.(x, y);
  }

  return (
    <div
      ref={box}
      className={`surface ${className ?? ''}`}
      style={style}
      data-surface={id}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onContextMenu={(event) => event.preventDefault()}
    >
      <svg viewBox={`0 0 ${width} ${height}`}>{children}</svg>
      <canvas ref={inkCanvas} width={pixels.width} height={pixels.height} />
      <canvas ref={liveCanvas} width={pixels.width} height={pixels.height} />
    </div>
  );
}
