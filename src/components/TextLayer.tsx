// 글상자 층. 텍스트 도구일 때만 눌리고, 다른 도구일 때는 필기가 그대로 지나간다.
import { Move, MoveHorizontal, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { tapOnlyCloses } from '../ink/dismiss';
import { isBlank, sanitize } from '../text/html';
import { newId } from '../tools/decor';
import type { Item, TextItem } from '../tools/types';
import { TextBar } from './TextBar';

const WIDTH = 360;

interface Props {
  items: Item[] | undefined;
  editable: boolean;
  /** 페이지 좌표 1이 화면에서 몇 px인지 */
  scale: number;
  /** 확대 배율. 손잡이 단추는 확대해도 화면에서 같은 크기로 둔다 */
  zoom: number;
  width: number;
  height: number;
  pad: number;
  /** 지금 저장된 목록에 변화를 줘서 저장한다 */
  onChange(change: (items: Item[]) => Item[]): void;
}

export function TextLayer({ items, editable, scale, zoom, width, height, pad, onChange }: Props) {
  const layer = useRef<HTMLDivElement>(null);
  /** 아직 저장하지 않은 새 상자. 글을 쓰면 저장한다. */
  const [fresh, setFresh] = useState<TextItem | null>(null);
  /** 지금 고치는 상자 */
  const [active, setActive] = useState<string | null>(null);
  const tap = useRef<{ x: number; y: number; closes: boolean } | null>(null);

  const saved = (items ?? []).filter((item): item is TextItem => item.type === 'text');
  const boxes = fresh && !saved.some((box) => box.id === fresh.id) ? [...saved, fresh] : saved;

  useEffect(() => {
    if (editable) return;
    setFresh(null);
    setActive(null);
  }, [editable]);

  const save = (box: TextItem) =>
    onChange((current) => {
      const old = current.find((item) => item.id === box.id);
      if (old?.type === 'text' && old.html === box.html && old.x === box.x && old.y === box.y && old.w === box.w && old.line === box.line) return current;
      return old ? current.map((item) => (item.id === box.id ? box : item)) : [...current, box];
    });
  const remove = (id: string) => {
    onChange((current) => (current.some((item) => item.id === id) ? current.filter((item) => item.id !== id) : current));
    setFresh((box) => (box?.id === id ? null : box));
    setActive(null);
  };

  /** (x, y)에 새 상자를 만들고 바로 자판이 뜨게 한다. 같은 누름 안에서 초점을 줘야 한다. */
  function add(x: number, y: number) {
    const left = Math.max(-pad, Math.min(x, width + pad - 120));
    const box: TextItem = { type: 'text', id: newId(), x: left, y: Math.max(0, Math.min(y, height - 40)), w: Math.min(WIDTH, width + pad - left), html: '' };
    flushSync(() => {
      setFresh(box);
      setActive(box.id);
    });
    focus(box.id);
  }

  function focus(id: string) {
    const content = layer.current!.querySelector<HTMLElement>(`[data-box="${id}"] .text-content`);
    if (content && document.activeElement !== content) content.focus();
  }

  /** 쓰는 상자의 줄 간격을 바꾼다 */
  function setLine(line: number) {
    const box = boxes.find((item) => item.id === active);
    const content = layer.current!.querySelector(`[data-box="${active}"] .text-content`);
    if (!box || !content) return;
    const next = { ...box, line, html: sanitize(content.innerHTML) };
    if (fresh?.id === box.id) setFresh(next);
    if (!isBlank(next.html)) save(next);
  }

  const point = (event: { clientX: number; clientY: number }) => {
    const bounds = layer.current!.getBoundingClientRect();
    return { x: ((event.clientX - bounds.left) / bounds.width) * (width + pad * 2) - pad, y: ((event.clientY - bounds.top) / bounds.height) * height };
  };

  if (!boxes.length && !editable) return null;

  return (
    <div
      ref={layer}
      className={editable ? 'text-layer editable' : 'text-layer'}
      style={{ width: width + pad * 2, height, transform: `scale(${scale})`, '--k': 1 / (scale * zoom) } as CSSProperties}
      // 텍스트 도구일 때의 누름은 필기로 넘기지 않는다.
      {...(editable && {
        onPointerDown: (event: React.PointerEvent) => {
          event.stopPropagation();
          tap.current = event.target === layer.current ? { x: event.clientX, y: event.clientY, closes: tapOnlyCloses() } : null;
          // 손가락·펜은 뗀 뒤에 마우스 신호가 따라와 방금 준 초점을 뺏는다. 그 신호를 막는다.
          if (tap.current) event.preventDefault();
        },
        // 글 바깥(빈 곳·테두리)을 누른 것이 글의 초점을 가져가지 않게 한다.
        onMouseDown: (event: React.MouseEvent) => {
          if (!(event.target as Element).closest('.text-content')) event.preventDefault();
        },
        // 자판이 안 올라온 기기를 위해 누름이 끝난 뒤 한 번 더 초점을 준다.
        onClick: () => {
          if (active) focus(active);
        },
        onPointerMove: (event: React.PointerEvent) => event.stopPropagation(),
        onPointerUp: (event: React.PointerEvent) => {
          event.stopPropagation();
          const from = tap.current;
          tap.current = null;
          if (!from || Math.hypot(event.clientX - from.x, event.clientY - from.y) > 10) return;
          // 글을 쓰던 중이거나 스티커를 고른 채 빈 곳을 누르면 마치기만 한다. 빈 상자였다면 누른 곳에 새로 만든다.
          const focused = document.activeElement as HTMLElement | null;
          if (focused?.closest('.text-content')) focused.blur();
          if (from.closes) return;
          const at = point(event);
          // 누른 자리가 글 안쪽이 되게 왼쪽·위로 조금 당긴다.
          add(at.x - 12 / scale, at.y - 12 / scale);
        },
        onContextMenu: (event: React.MouseEvent) => event.stopPropagation(),
      })}
    >
      {boxes.map((box) => (
        <TextBox
          key={box.id}
          box={box}
          pad={pad}
          editable={editable}
          active={editable && active === box.id}
          point={point}
          onFocus={() => setActive(box.id)}
          onSave={save}
          onLeave={(next) => {
            setActive((id) => (id === box.id ? null : id));
            if (isBlank(next.html)) return remove(box.id);
            save(next);
            setFresh((current) => (current?.id === box.id ? null : current));
          }}
          onRemove={() => remove(box.id)}
        />
      ))}
      {editable && active && <TextBar line={boxes.find((box) => box.id === active)?.line} onLine={setLine} onNewBox={() => add(width / 2 - WIDTH / 2, height / 3)} />}
    </div>
  );
}

interface BoxProps {
  box: TextItem;
  pad: number;
  editable: boolean;
  active: boolean;
  point(event: { clientX: number; clientY: number }): { x: number; y: number };
  onFocus(): void;
  onSave(box: TextItem): void;
  onLeave(box: TextItem): void;
  onRemove(): void;
}

function TextBox({ box, pad, editable, active, point, onFocus, onSave, onLeave, onRemove }: BoxProps) {
  const content = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState<{ x: number; y: number; w: number } | null>(null);
  const drag = useRef<{ mode: 'move' | 'width'; x: number; y: number } | null>(null);
  const latest = useRef({ box, onSave });
  latest.current = { box, onSave };
  const timer = useRef(0);

  const read = (): TextItem => ({ ...latest.current.box, html: sanitize(content.current!.innerHTML) });

  // 고치는 중이 아닐 때만 저장된 글로 바꾼다(커서가 튀지 않게).
  useEffect(() => {
    const element = content.current!;
    if (document.activeElement === element) return;
    const html = sanitize(box.html);
    if (element.innerHTML !== html) element.innerHTML = html;
  }, [box.html]);

  // 쓰는 도중에 장이 넘어가거나 앱이 닫혀도 글을 잃지 않는다.
  useEffect(() => {
    const element = content.current!;
    const flush = () => {
      if (!timer.current) return;
      clearTimeout(timer.current);
      timer.current = 0;
      const html = sanitize(element.innerHTML);
      if (!isBlank(html)) latest.current.onSave({ ...latest.current.box, html });
    };
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  const shown = shift ? { ...box, ...shift } : box;
  const grab = (mode: 'move' | 'width') => ({
    onPointerDown: (event: React.PointerEvent) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { mode, ...point(event) };
    },
    onPointerMove: (event: React.PointerEvent) => {
      if (!drag.current) return;
      const at = point(event);
      const dx = at.x - drag.current.x;
      const dy = at.y - drag.current.y;
      setShift(drag.current.mode === 'move' ? { x: box.x + dx, y: box.y + dy, w: box.w } : { x: box.x, y: box.y, w: Math.max(80, box.w + dx) });
    },
    onPointerUp: () => {
      drag.current = null;
      if (shift) onSave({ ...read(), ...shift });
      setShift(null);
    },
    // 단추를 눌러도 글의 초점이 남게
    onMouseDown: (event: React.MouseEvent) => event.preventDefault(),
  });

  return (
    <div className={active ? 'text-box active' : 'text-box'} data-box={box.id} style={{ left: shown.x + pad, top: shown.y, width: shown.w }}>
      <div
        ref={content}
        className="text-content"
        style={{ lineHeight: box.line }}
        contentEditable={editable}
        suppressContentEditableWarning
        onFocus={onFocus}
        onInput={() => {
          clearTimeout(timer.current);
          timer.current = window.setTimeout(() => {
            timer.current = 0;
            const next = read();
            if (!isBlank(next.html)) onSave(next);
          }, 1200);
        }}
        onBlur={() => {
          clearTimeout(timer.current);
          timer.current = 0;
          onLeave(read());
        }}
        // 붙여넣기는 글자만 받는다.
        onPaste={(event) => {
          event.preventDefault();
          document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
        }}
        onPointerUp={(event) => {
          const item = (event.target as Element).closest('ul.check > li');
          // 네모(글 왼쪽 바깥)를 누르면 체크를 바꾼다.
          if (!editable || !item || event.clientX > item.getBoundingClientRect().left) return;
          item.classList.toggle('done');
          onSave(read());
        }}
      />
      {active && (
        <>
          <button className="text-grip move" aria-label="글상자 옮기기" {...grab('move')}>
            <Move aria-hidden />
          </button>
          <button
            className="text-grip trash"
            aria-label="글상자 삭제"
            onPointerDown={(event) => event.preventDefault()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onRemove}
          >
            <Trash2 aria-hidden />
          </button>
          <button className="text-grip width" aria-label="글상자 폭" {...grab('width')}>
            <MoveHorizontal aria-hidden />
          </button>
        </>
      )}
    </div>
  );
}
