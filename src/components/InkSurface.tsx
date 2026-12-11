import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { isDoubleTap, isTap, type Stroke } from '../ink/doubletap';
import { gestureRecent, hasBarrel, markPen, penRecent } from '../ink/input';
import { render } from '../ink/render';
import { store } from '../store/surfaces';
import { eraser } from '../tools';
import type { Item, Point, PointerTool, ToolSession } from '../tools/types';
import { follow, gridText, selectionPoints, type Trail } from './barrel';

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

/** 캔버스 하나의 최대 픽셀 수. 태블릿 메모리를 넘기지 않는다. */
const MAX_PIXELS = 9_000_000;

/** 선을 긋고 이만큼(ms) 멈춰 있으면 도형으로 보정한다 */
const HOLD = 500;
/** 멈춘 것을 못 알아챘어도, 이만큼 멈췄다가 펜을 떼면 보정한다 */
const HOLD_ON_LIFT = 300;
/** 이 거리(px) 안의 움직임은 손 떨림으로 보고 멈춘 것으로 친다 */
const STILL = 12;

/** 직전의 펜 톡. added는 그 톡이 남긴 저장 상태(점)이다. */
let lastTap: (Stroke & { id: string; added: Item[] | null }) | null = null;

interface Writing {
  pointerId: number;
  session: ToolSession;
  stroke: Stroke;
  pen: boolean;
  before: Item[];
  /** 멈춤을 재는 기준 위치 */
  rest: { x: number; y: number; time: number; timer: number };
}

export function InkSurface({ id, width, height, brush, zoom = 1, onUndo, onTap, isTapZone, className, style, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const inkCanvas = useRef<HTMLCanvasElement>(null);
  const liveCanvas = useRef<HTMLCanvasElement>(null);
  const [pixels, setPixels] = useState({ width: 0, height: 0 });
  const [draft, setDraft] = useState<Item[] | null>(null);
  const writing = useRef<Writing | null>(null);
  const tap = useRef<{ pointerId: number; x: number; y: number; time: number } | null>(null);
  /** 글자 선택으로 지우는 중인 작업 */
  const selecting = useRef<{ session: ToolSession; timer: number } | null>(null);
  const trail = useRef<Trail | null>(null);

  useSyncExternalStore(store.subscribe, store.version);
  const items = store.items(id);

  useEffect(() => store.load(id), [id]);

  // 쓰는 도중에 영역이 바뀌거나 닫혀도 획을 잃지 않는다.
  useEffect(
    () => () => {
      clearTimeout(writing.current?.rest.timer);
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

  function toPoint(event: { clientX: number; clientY: number; pressure?: number }): Point {
    const bounds = box.current!.getBoundingClientRect();
    const round = (n: number) => Math.round(n * 10) / 10;
    return [
      round(((event.clientX - bounds.left) / bounds.width) * width),
      round(((event.clientY - bounds.top) / bounds.height) * height),
      Math.round((event.pressure ?? 0.5) * 1000) / 1000,
    ];
  }

  function startSession(tool: PointerTool, point: Point, simulatePressure: boolean, current: Item[]): ToolSession {
    return tool.start(
      {
        items: current,
        color: brush.color,
        size: tool === eraser ? brush.eraserSize : brush.size,
        variant: tool === eraser ? brush.eraserVariant : brush.variant,
        simulatePressure,
        preview: (item) => render(liveCanvas.current!, item ? [item] : [], width),
        draft: setDraft,
        commit: (next) => store.commit(id, next),
      },
      point,
    );
  }

  // 아래의 선택 처리는 화면이 다시 그려져도 이어져야 하므로 최신 함수를 ref로 읽는다.
  const latest = useRef({ startSession, toPoint });
  latest.current = { startSession, toPoint };

  function endSelectingSession() {
    const active = selecting.current;
    if (!active) return;
    selecting.current = null;
    clearTimeout(active.timer);
    active.session.end();
  }

  function finishSelecting() {
    const used = selecting.current || trail.current;
    trail.current = null;
    if (!used) return;
    endSelectingSession();
    // 선택을 풀어야 안드로이드의 복사 메뉴와 손잡이가 사라진다.
    getSelection()?.removeAllRanges();
  }

  useEffect(() => {
    const onSelection = () => {
      // 평범한 펜·손가락·마우스가 닿아 있을 때의 선택은 지우개가 아니다.
      if (writing.current || tap.current) return;
      const found = grid.current && selectionPoints(grid.current);
      if (!found) {
        trail.current = null;
        return;
      }
      markPen();
      const step = follow(trail.current, found);
      trail.current = step.trail;
      if (!step.erase) return;
      const { startSession, toPoint } = latest.current;
      // 이어지지 않는 곳은 따로 지우기 시작한다.
      if (!step.joined) endSelectingSession();
      if (!selecting.current) {
        const current = store.items(id);
        if (!current) return;
        selecting.current = { session: startSession(eraser, toPoint(step.erase.from), false, current), timer: 0 };
      }
      selecting.current.session.move([toPoint(step.erase.to)]);
      // 펜을 멀리 떼어 아무 신호가 없을 때를 위한 마무리. 긋다가 잠깐 멈춘 것과 헷갈리지 않게 넉넉히 둔다.
      clearTimeout(selecting.current.timer);
      selecting.current.timer = window.setTimeout(finishSelecting, 2500);
    };
    document.addEventListener('selectionchange', onSelection);
    // 다른 일(쓰기, 되돌리기)을 시작하기 전에 지우던 것을 먼저 저장한다. 늦게 저장하면 새 작업을 덮어쓴다.
    document.addEventListener('pointerdown', finishSelecting, true);
    return () => {
      document.removeEventListener('selectionchange', onSelection);
      document.removeEventListener('pointerdown', finishSelecting, true);
      finishSelecting();
    };
  }, [id]);

  /** 필기·누르기 신호가 정상으로 온 동안에는 글자가 선택되지 않게 한다(길게 누르기 방지). */
  function lockGrid(locked: boolean) {
    if (grid.current) grid.current.style.userSelect = locked ? 'none' : 'text';
  }

  function onPointerDown(event: React.PointerEvent) {
    const point = toPoint(event);
    const { pointerType } = event;
    if (pointerType === 'pen') markPen();
    lockGrid(true);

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

    // 버튼(또는 지우개 끝)을 접촉 신호로 알려 주는 기기에서는 바로 지우개
    const penButton = hasBarrel(event);
    const session = startSession(penButton ? eraser : brush.tool, point, pointerType !== 'pen', items);
    writing.current = {
      pointerId: event.pointerId,
      session,
      pen: pointerType === 'pen',
      before: items,
      stroke: { x: event.clientX, y: event.clientY, time: performance.now(), duration: 0, travel: 0 },
      rest: { x: event.clientX, y: event.clientY, time: performance.now(), timer: 0 },
    };
  }

  function onPointerMove(event: React.PointerEvent) {
    if (event.pointerType === 'pen') {
      markPen();
      if (!writing.current) {
        // 떠 있는 신호: 선택으로 지우던 것은 끝났고, 다음 접촉을 위해 글자판을 풀어 둔다.
        if (event.pressure === 0) {
          finishSelecting();
          tap.current = null;
          lockGrid(false);
        }
        // 버튼을 누른 채 대면 pointerdown 없이 움직임만 오는 기기가 있다.
        if (event.pressure > 0 && hasBarrel(event)) onPointerDown(event);
      }
    }
    const active = writing.current;
    if (active?.pointerId !== event.pointerId) return;
    const { stroke, rest, session } = active;
    stroke.travel = Math.max(stroke.travel, Math.hypot(event.clientX - stroke.x, event.clientY - stroke.y));
    const native = event.nativeEvent;
    const coalesced = native.getCoalescedEvents?.() ?? [];
    session.move((coalesced.length ? coalesced : [native]).map(toPoint));

    if (session.snap && Math.hypot(event.clientX - rest.x, event.clientY - rest.y) > STILL) {
      clearTimeout(rest.timer);
      const timer = window.setTimeout(() => session.snap?.(), HOLD);
      active.rest = { x: event.clientX, y: event.clientY, time: performance.now(), timer };
    }
  }

  function finishStroke(lifted: boolean) {
    const { session, stroke, pen, before, rest } = writing.current!;
    writing.current = null;
    clearTimeout(rest.timer);
    stroke.duration = performance.now() - stroke.time;

    if (pen && lifted && lastTap?.id === id && isDoubleTap(lastTap, stroke)) {
      session.cancel();
      // 첫 번째 톡이 남긴 점은 흔적 없이 없애고, 그 전 작업을 되돌린다.
      if (lastTap.added) store.discard(id, lastTap.added);
      lastTap = null;
      onUndo();
      return;
    }
    if (performance.now() - rest.time >= HOLD_ON_LIFT) session.snap?.();
    session.end();
    const after = store.items(id)!;
    lastTap = pen && lifted && isTap(stroke) ? { ...stroke, id, added: after === before ? null : after } : null;
  }

  function onPointerEnd(event: React.PointerEvent) {
    lockGrid(false);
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
      {/* S펜 버튼을 누른 채 대면 안드로이드가 이 글자를 선택한다 */}
      <div ref={grid} className="barrel-grid" aria-hidden>
        {gridText(pixels.width, pixels.height)}
      </div>
    </div>
  );
}
