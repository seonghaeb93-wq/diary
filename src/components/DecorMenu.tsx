// 붙인 테이프·스티커의 수정창: 겹치는 순서, 테이프 폭과 끝 모양, 삭제.
// 화면 크기로 따로 띄워서, 다이어리를 확대해도 함께 커지지 않는다.
import { Trash2 } from 'lucide-react';
import { useLayoutEffect, useRef, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { CAPS, tapePath, type Cap } from '../decor/caps';
import type { Order } from '../decor/geometry';
import type { DecorItem } from '../tools/types';

const ORDERS: [Order, string][] = [
  ['front', '맨 앞으로'],
  ['forward', '한 칸 앞으로'],
  ['backward', '한 칸 뒤로'],
  ['back', '맨 뒤로'],
];
/** 기본 폭에 곱하는 값 */
const WIDTHS: [number, string][] = [
  [0.45, '아주 좁게'],
  [0.7, '좁게'],
  [1, '보통'],
  [1.5, '넓게'],
];

interface Props {
  item: DecorItem;
  /** 붙어 있는 장 */
  surface: RefObject<HTMLDivElement | null>;
  width: number;
  height: number;
  pad: number;
  /** 이 장의 기본 테이프 폭 */
  base: number;
  onChange(next: DecorItem): void;
  onOrder(how: Order): void;
  onRemove(): void;
}

/** 끝 모양 미리 보기. side 1은 오른쪽 끝 */
function CapIcon({ cap, side }: { cap: Cap; side: 0 | 1 }) {
  return (
    <svg viewBox="-2 -9 30 18" width={30} height={18} aria-hidden>
      <path d={side ? tapePath(26, 14, 'flat', cap, 'icon') : tapePath(26, 14, cap, 'flat', 'icon')} fill="currentColor" />
    </svg>
  );
}

export function DecorMenu({ item, surface, width, height, pad, base, onChange, onOrder, onRemove }: Props) {
  const box = useRef<HTMLDivElement>(null);

  // 붙인 것의 아래(자리가 없으면 위)에, 화면 안에 놓는다.
  useLayoutEffect(() => {
    const menu = box.current!;
    const page = surface.current!.getBoundingClientRect();
    const scale = page.width / (width + pad * 2);
    const middle = item.type === 'sticker' ? item : { x: (item.x1 + item.x2) / 2, y: (item.y1 + item.y2) / 2 };
    const reach = (item.type === 'sticker' ? item.size / 2 : Math.abs(item.y2 - item.y1) / 2 + item.width / 2) * scale + 36;
    const x = page.left + (middle.x + pad) * scale;
    const y = page.top + (middle.y / height) * page.height;
    const below = y + reach + menu.offsetHeight < window.innerHeight - 8;
    const top = below ? y + reach : y - reach - menu.offsetHeight;
    menu.style.left = `${Math.max(8, Math.min(window.innerWidth - menu.offsetWidth - 8, x - menu.offsetWidth / 2))}px`;
    menu.style.top = `${Math.max(8, Math.min(window.innerHeight - menu.offsetHeight - 8, top))}px`;
  });

  const capRow = () => {
    if (item.type !== 'tape') return null;
    // 화면에서 보이는 왼쪽(세로로 붙였으면 위쪽) 끝을 먼저
    const upright = Math.abs(item.y2 - item.y1) > Math.abs(item.x2 - item.x1);
    const reversed = upright ? item.y2 < item.y1 : item.x2 < item.x1;
    const ends = reversed ? (['cap2', 'cap1'] as const) : (['cap1', 'cap2'] as const);
    return ends.map((key, side) => (
      <div className="menu-row" key={key}>
        <span>{(upright ? ['위 끝', '아래 끝'] : ['왼쪽 끝', '오른쪽 끝'])[side]}</span>
        {CAPS.map((cap) => (
          <button key={cap.id} title={cap.name} aria-label={`${side ? '뒤' : '앞'} 끝 ${cap.name}`} aria-pressed={(item[key] ?? 'saw') === cap.id} onClick={() => onChange({ ...item, [key]: cap.id })}>
            <CapIcon cap={cap.id} side={side as 0 | 1} />
          </button>
        ))}
      </div>
    ));
  };

  return createPortal(
    <div
      ref={box}
      className="decor-menu"
      role="dialog"
      aria-label="붙인 것 수정"
      // 여기의 누름이 장에 필기로 전해지지 않게 한다.
      onPointerDown={(event) => event.stopPropagation()}
      onPointerMove={(event) => event.stopPropagation()}
      onPointerUp={(event) => event.stopPropagation()}
    >
      <div className="menu-row">
        <span>순서</span>
        {ORDERS.map(([how, name]) => (
          <button key={how} className="word" onClick={() => onOrder(how)}>
            {name}
          </button>
        ))}
      </div>
      {item.type === 'tape' && (
        <div className="menu-row">
          <span>폭</span>
          {WIDTHS.map(([times, name]) => (
            <button key={times} className="word" aria-pressed={Math.abs(item.width - base * times) < 0.5} onClick={() => onChange({ ...item, width: base * times })}>
              {name}
            </button>
          ))}
        </div>
      )}
      {capRow()}
      <div className="menu-row">
        <button className="word remove" onClick={onRemove}>
          <Trash2 size={15} aria-hidden />
          삭제
        </button>
      </div>
    </div>,
    document.body,
  );
}
