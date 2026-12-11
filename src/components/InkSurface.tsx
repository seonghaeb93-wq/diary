import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { isDoubleTap, isTap, type Stroke } from '../ink/doubletap';
import { gestureRecent, hasBarrel, hoverBarrel, markPen, penRecent } from '../ink/input';
import { render } from '../ink/render';
import { store } from '../store/surfaces';
import { eraser } from '../tools';
import type { Item, Point, PointerTool, ToolSession } from '../tools/types';

export interface Brush {
  tool: PointerTool;
  color: string;
  size: number;
  variant?: string;
  eraserSize: number;
  eraserVariant?: string;
  mouseWrites: boolean;
}

interface Props {
  id: string;
  width: number;
  height: number;
  brush: Brush;
  /** 확대 배율. 글씨가 흐려지지 않게 해상도를 맞춘다. */
  zoom?: number;
  /** 펜으로 톡톡 쳤을 때 */
  onUndo(): void;
  /** 손가락(또는 마우스 클릭)으로 누른 위치 */
  onTap?(x: number, y: number): void;
  /** 마우스로 쓰는 중에도 클릭을 선택으로 처리할 곳(날짜 숫자) */
  isTapZone?(x: number, y: number): boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

/** 펜이 떠 있는 동안 마지막으로 알려 온 S펜 버튼 상태 */
let barrelHeld = false;

/** 캔버스 하나의 최대 픽셀 수. 태블릿 메모리를 넘기지 않는다. */
const MAX_PIXELS = 9_000_000;

/** 직전의 펜 톡. added는 그 톡이 남긴 저장 상태(점)이다. */
let lastTap: (Stroke & { id: string; added: Item[] | null }) | null = null;

export function InkSurface({ id, width, height, brush, zoom = 1, onUndo, onTap, isTapZone, className, style, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const inkCanvas = useRef<HTMLCanvasElement>(null);
  const liveCanvas = useRef<HTMLCanvasElement>(null);
  const [pixels, setPixels] = useState({ width: 0, height: 0 });
  const [draft, setDraft] = useState<Item[] | null>(null);
  const writing = useRef<{ pointerId: number; session: ToolSession; stroke: Stroke; pen: boolean; before: Item[] } | null>(null);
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
      const density = window.devicePixelRatio || 1;
      const area = element.clientWidth * element.clientHeight || 1;
      const ratio = Math.min(density * zoom, Math.max(density, Math.sqrt(MAX_PIXELS / area)));
      setPixels({ width: Math.round(element.clientWidth * ratio), height: Math.round(element.clientHeight * ratio) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [zoom]);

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
    if (pointerType === 'pen') markPen();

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
    const penButton = hasBarrel(event) || (pointerType === 'pen' && barrelHeld);
    const tool = penButton ? eraser : brush.tool;
    const session = tool.start(
      {
        items,
        color: brush.color,
        size: tool === eraser ? brush.eraserSize : brush.size,
        variant: tool === eraser ? brush.eraserVariant : brush.variant,
        simulatePressure: pointerType !== 'pen',
        preview: (item) => render(liveCanvas.current!, item ? [item] : [], width),
        draft: setDraft,
        commit: (next) => store.commit(id, next),
      },
      point,
    );
    writing.current = {
      pointerId: event.pointerId,
      session,
      pen: pointerType === 'pen',
      before: items,
      stroke: { x: event.clientX, y: event.clientY, time: performance.now(), duration: 0, travel: 0 },
    };
  }

  function onPointerMove(event: React.PointerEvent) {
    if (event.pointerType === 'pen') {
      markPen();
      if (!writing.current) {
        barrelHeld = hoverBarrel(event);
        // 버튼을 누른 채 대면 pointerdown 없이 움직임만 오는 기기가 있다.
        if (event.pressure > 0 && hasBarrel(event)) onPointerDown(event);
      }
    }
    if (writing.current?.pointerId !== event.pointerId) return;
    const { stroke } = writing.current;
    stroke.travel = Math.max(stroke.travel, Math.hypot(event.clientX - stroke.x, event.clientY - stroke.y));
    const native = event.nativeEvent;
    const coalesced = native.getCoalescedEvents?.() ?? [];
    writing.current.session.move((coalesced.length ? coalesced : [native]).map(toPoint));
  }

  function finishStroke(lifted: boolean) {
    const { session, stroke, pen, before } = writing.current!;
    writing.current = null;
    stroke.duration = performance.now() - stroke.time;

    if (pen && lifted && lastTap?.id === id && isDoubleTap(lastTap, stroke)) {
      session.cancel();
      // 첫 번째 톡이 남긴 점은 흔적 없이 없애고, 그 전 작업을 되돌린다.
      if (lastTap.added) store.discard(id, lastTap.added);
      lastTap = null;
      onUndo();
      return;
    }
    session.end();
    const after = store.items(id)!;
    lastTap = pen && lifted && isTap(stroke) ? { ...stroke, id, added: after === before ? null : after } : null;
  }

  function onPointerEnd(event: React.PointerEvent) {
    if (writing.current?.pointerId === event.pointerId) {
      finishStroke(event.type === 'pointerup');
      return;
    }
    const start = tap.current;
    if (start?.pointerId !== event.pointerId) return;
    tap.current = null;

    // 손바닥이 닿은 것을 누르기로 보지 않는다.
    const palm = event.pointerType === 'touch' && penRecent();
    const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10;
    if (event.type !== 'pointerup' || palm || gestureRecent() || moved || performance.now() - start.time > 500) return;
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
