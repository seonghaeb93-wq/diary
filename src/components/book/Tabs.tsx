// 책 밖으로 튀어나온 인덱스(북마크). 끌어서 위·오른쪽·아래 변의 원하는 자리로 옮긴다.
import { useRef } from 'react';
import type { Bookmark as Mark, Prefs } from '../../store/backupFormat';

/** 0은 '옮긴 적 없음'이라 가장 앞자리는 이 값이다. */
export const MIN_AT = 0.001;
export const MARK_COLORS = ['#ff8fa8', '#ffb74d', '#ffe066', '#8fd18f', '#7ec8ff', '#b39ddb'];

/** 인덱스 자리(0~1)를 변 위의 위치(%)로 */
const ALONG = 82;

/** 다이어리 밖으로 튀어나온 인덱스. 끌어서 위·오른쪽·아래 변의 원하는 자리로 옮긴다. */
export function Tabs({ book, marks, closed, small, onChange, onOpen }: { book: { key: string; name: string }[]; marks: Prefs['bookmarks']; closed: boolean; small: boolean; onChange(marks: Prefs['bookmarks']): void; onOpen(page: number): void }) {
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const index = (key: string) => book.findIndex((leaf) => leaf.key === key);
  const sorted = Object.entries(marks)
    .filter(([key]) => index(key) >= 0)
    .sort(([a], [b]) => index(a) - index(b));
  /** 옮긴 적이 없는 것(at 0)은 장 순서대로 놓는다. */
  const spot = (page: string) => {
    const mark = marks[page];
    if (mark.at) return mark.at;
    const same = sorted.filter(([, other]) => other.side === mark.side);
    return Math.max(MIN_AT, same.findIndex(([other]) => other === page) / Math.max(5, same.length - 1));
  };

  // 작은 책은 왼쪽에 링 자리(5px)가 있어, 위·아래 인덱스는 표지 폭(90%) 안에 놓는다.
  const along = (side: Mark['side'], percent: number) => (small && side !== 'right' ? `calc(5px + ${percent * 0.9}%)` : `${percent}%`);

  return sorted.map(([page, mark]) => (
    <button
      key={page}
      className={`tab ${mark.side}`}
      // 겹치면 앞 장 것이 위에 보인다. 덮은 책에서는 표지 뒤로 들어가 튀어나온 부분만 보인다.
      style={{ background: mark.color, zIndex: closed ? -index(page) - 1 : book.length - index(page), [mark.side === 'right' ? 'top' : 'left']: along(mark.side, 3 + spot(page) * ALONG) }}
      title={book[index(page)].name}
      aria-label={`${book[index(page)].name} 인덱스`}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, moved: false };
      }}
      onPointerMove={(event) => {
        const d = drag.current;
        if (!d || !event.buttons) return;
        if (!d.moved && Math.hypot(event.clientX - d.x, event.clientY - d.y) < 8) return;
        d.moved = true;
        // 가장 가까운 가장자리(위·오른쪽·아래)를 따라 손을 따라온다.
        const bounds = event.currentTarget.parentElement!.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width;
        const y = (event.clientY - bounds.top) / bounds.height;
        const distances = [
          ['top', Math.abs(y) * bounds.height],
          ['right', Math.abs(1 - x) * bounds.width],
          ['bottom', Math.abs(1 - y) * bounds.height],
        ] as const;
        const side = [...distances].sort((a, b) => a[1] - b[1])[0][0];
        // 인덱스의 가운데(폭의 절반 6.5%)가 손끝에 오게 한다.
        const at = Math.max(MIN_AT, Math.min(1, (((side === 'right' ? y : x) * 100 - 6.5 - 3) / ALONG)));
        // 다른 인덱스가 따라 밀리지 않게 지금 자리를 함께 적는다.
        const fixed = Object.fromEntries(sorted.map(([key, other]) => [key, { ...other, at: spot(key) }]));
        onChange({ ...marks, ...fixed, [page]: { ...mark, side, at } });
      }}
      onClick={() => {
        if (!drag.current?.moved) onOpen(index(page));
        drag.current = null;
      }}
    />
  ));
}

/** 새 인덱스를 오른쪽 변의 빈자리에 둔다. */
export function freeSpot(marks: Prefs['bookmarks']) {
  const taken = Object.values(marks).filter((mark) => mark.side === 'right').map((mark, i) => mark.at || i / 5);
  return [MIN_AT, 0.2, 0.4, 0.6, 0.8, 1].find((at) => taken.every((other) => Math.abs(other - at) > 0.15)) ?? 1;
}
