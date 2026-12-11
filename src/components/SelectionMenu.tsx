// 올가미 위에 뜨는 어두운 단추 줄. 화면 크기로 따로 띄워 확대해도 커지지 않는다.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  /** 가운데 x, 위에 둘 자리의 아래 끝, 자리가 없을 때 아래에 둘 위 끝(화면 좌표) */
  place(): { x: number; above: number; below: number };
  children: ReactNode;
}

export function SelectionMenu({ place, children }: Props) {
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const menu = box.current!;
    const { x, above, below } = place();
    const top = above - menu.offsetHeight >= 8 ? above - menu.offsetHeight : below;
    menu.style.left = `${Math.max(8, Math.min(window.innerWidth - menu.offsetWidth - 8, x - menu.offsetWidth / 2))}px`;
    menu.style.top = `${Math.max(8, Math.min(window.innerHeight - menu.offsetHeight - 8, top))}px`;
  });

  return createPortal(
    <div
      ref={box}
      className="selection-menu"
      // 여기의 누름이 장에 필기로 전해지지 않게 한다.
      onPointerDown={(event) => event.stopPropagation()}
      onPointerMove={(event) => event.stopPropagation()}
      onPointerUp={(event) => event.stopPropagation()}
    >
      {children}
    </div>,
    document.body,
  );
}
