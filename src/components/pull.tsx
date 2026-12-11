// 걸이나 스티커북에서 끌어다 다이어리에 놓기.
import { inside } from '../decor/geometry';
import { store } from '../store/surfaces';
import { newId, stickerSize, tapeWidth } from '../tools/decor';
import type { DecorItem } from '../tools/types';

export type Pulled = { type: 'tape'; pattern: string } | { type: 'sticker'; art: string };

/** 놓은 자리의 장에 붙인다. 다이어리 밖이면 아무것도 하지 않는다. */
function drop(pulled: Pulled, clientX: number, clientY: number) {
  const surface = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-surface]');
  const id = surface?.dataset.surface;
  const items = id ? store.items(id) : undefined;
  // 잠근 장에는 끌어다 붙일 수 없다.
  if (!surface || !id || !items || surface.dataset.locked) return;
  const [width, height] = [Number(surface.dataset.w), Number(surface.dataset.h)];
  const bounds = surface.getBoundingClientRect();
  const pad = Number(surface.dataset.pad) || 0;
  const x = ((clientX - bounds.left) / bounds.width) * (width + pad * 2) - pad;
  const y = ((clientY - bounds.top) / bounds.height) * height;

  const strip = tapeWidth(width);
  const item: DecorItem =
    pulled.type === 'tape'
      ? { type: 'tape', id: newId(), pattern: pulled.pattern, x1: x - strip * 3, y1: y, x2: x + strip * 3, y2: y, width: strip }
      : { type: 'sticker', id: newId(), art: pulled.art, x, y, size: stickerSize(width, pulled.art), rotation: 0 };
  store.commit(id, [...items, inside(item, width, height, pad)]);
}

/**
 * 누른 채 움직이면 ghost의 복사본이 따라오고, 장 위에서 놓으면 붙는다.
 * 끌었는지는 didPull()로 확인한다(끈 뒤의 클릭을 무시하려고).
 */
let pulledLast = false;
/** 키보드로 누른 것(detail 0)은 끌기와 상관이 없다. */
export const didPull = (event: React.MouseEvent) => event.detail > 0 && pulledLast;

/** 꾹 누른 뒤 끌면 스티커북 안에서 자리를 바꿀 수도 있다 */
export interface Arrange {
  held(): boolean;
  /** 책 안의 자리에 놓았으면 처리하고 true */
  onDrop(x: number, y: number): boolean;
}

export function startPull(event: React.PointerEvent, ghost: Element, pulled: Pulled, arrange?: Arrange) {
  const { pointerId, clientX, clientY } = event;
  let copy: HTMLElement | null = null;
  pulledLast = false;

  const move = (next: PointerEvent) => {
    if (next.pointerId !== pointerId) return;
    if (!copy && Math.hypot(next.clientX - clientX, next.clientY - clientY) < 12) return;
    if (!copy) {
      pulledLast = true;
      copy = document.createElement('div');
      copy.className = `pull-ghost ${pulled.type}`;
      copy.appendChild(ghost.cloneNode(true));
      document.body.appendChild(copy);
    }
    // 스티커북 위에서는 책장 넘기기일 수 있으니 따라오는 그림을 감춘다.
    copy.style.visibility = !arrange?.held() && document.elementFromPoint(next.clientX, next.clientY)?.closest('.binder-open') ? 'hidden' : '';
    copy.style.transform = `translate(${next.clientX}px, ${next.clientY}px) translate(-50%, -50%)`;
  };
  const end = (next: PointerEvent) => {
    if (next.pointerId !== pointerId) return;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    if (!copy) return;
    copy.remove();
    if (next.type !== 'pointerup') return;
    if (arrange?.held() && arrange.onDrop(next.clientX, next.clientY)) return;
    drop(pulled, next.clientX, next.clientY);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
}
