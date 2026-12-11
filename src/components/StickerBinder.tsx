// 8공 스티커 다이어리. 놓인 자리에서 펼쳐지고, 펼친 채로 다이어리에 붙인다.
import { Bookmark, ChevronLeft, ChevronRight, ImagePlus, Maximize2, Minus, Pencil, Trash2, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { COVERS, CoverFill } from '../covers';
import { ALL_PAGES, PAGE_NO } from '../decor/catalog';
import { LOGO } from '../decor/pictures';
import { StickerArt } from '../decor/DecorShapes';
import { arranged, moveTo } from '../decor/geometry';
import { MADE, assets } from '../store/assets';
import type { Bookmark as Mark, Prefs, Spot } from '../store/backupFormat';
import { clonePage, closeCover, coverWith, finishFlip, flip, openCover } from './flip';
import { Floating } from './Floating';
import { PageMenu } from './PageMenu';
import { RoundWord } from './RoundWord';
import { StickerMaker } from './StickerMaker';
import { didPull, startPull } from './pull';

/** 한 장에 들어가는 수: 스티커 5×5, 표지 3×3. 내 이미지 장은 위에 단추 줄이 있어 4줄 */
const PER_PAGE = 25;
const PER_MINE = 20;
const PER_COVER = 9;

/** 작은 아이콘 → 닫힌 책 → 펼침. mini는 펼친 채로 작게 */
type View = 'icon' | 'shut' | 'open' | 'mini';
const VIEW_KEY = 'diary.binder';

function loadView(): { view: View; spread: number } {
  try {
    const { view, spread } = JSON.parse(localStorage.getItem(VIEW_KEY) ?? '{}');
    return { view: ['shut', 'open', 'mini'].includes(view) ? view : 'icon', spread: Number.isInteger(spread) && spread > 0 ? spread : 0 };
  } catch {
    return { view: 'icon', spread: 0 };
  }
}

/** 꾹 누른 것으로 보는 시간(ms) */
const HOLD = 550;

interface Leaf {
  /** 인덱스를 저장하는 이름표. 장이 늘거나 줄어도 같은 장을 가리킨다. */
  key: string;
  /** 장 위에 적는 제목. 넘쳐서 이어지는 장은 비운다. */
  title: string;
  /** 번호 없는 장 이름 */
  name: string;
  /** 장 고르는 목록에 적는 이름. 이어지는 장은 번호가 붙는다. */
  label: string;
  kind: 'cover' | 'mine' | 'art' | 'custom';
  /** 이 장에 놓이는 것: 스티커나 표지의 id */
  ids: string[];
  /** 순서를 함께 쓰는 장들의 이름표("점"과 "점 2") */
  group: string;
  /** 그 묶음의 전체 순서 */
  all: string[];
}

/** 넘치는 것은 다음 장으로. 비어 있어도 한 장은 있다. */
function split(key: string, title: string, kind: Leaf['kind'], ids: string[], per: number): Leaf[] {
  return Array.from({ length: Math.max(1, Math.ceil(ids.length / per)) }, (_, i) => ({
    key: i ? `${key}#${i + 1}` : key,
    title: i ? '' : title,
    name: title,
    label: i ? `${title} ${i + 1}` : title,
    kind,
    ids: ids.slice(i * per, (i + 1) * per),
    group: key,
    all: ids,
  }));
}

/** '내 사진 넣기' 칸 */
const ADD = '+';

/** 장 순서: 표지, 내 이미지·스티커 만들기, 내 스티커(올가미로 만든 것), 기본 스티커, 내가 만든 장 */
function leaves(order: Prefs['order']): Leaf[] {
  const own = assets.list('sticker');
  const covers = [...COVERS.map((cover) => cover.id), ...assets.list('cover').map((asset) => asset.id), ADD];
  return [
    ...split('cover', '표지', 'cover', covers, PER_COVER),
    ...split('mine', '내 이미지', 'mine', arranged(own.filter((asset) => !asset.page).map((asset) => asset.id), order.mine), PER_MINE),
    // 올가미로 만든 스티커는 내 이미지 바로 옆 장에 모은다. 비어 있어도 자리는 있다.
    ...split(`c:${MADE}`, MADE, 'custom', arranged([...LOGO.arts.map((art) => art.id), ...own.filter((asset) => asset.page === MADE).map((asset) => asset.id)], order[`c:${MADE}`]), PER_PAGE),
    ...ALL_PAGES.map((page): Leaf => {
      const key = `a:${PAGE_NO[page.title]}`;
      const ids = arranged(page.arts.map((art) => art.id), order[key]);
      // '식물 2'처럼 이어지는 장은 장 위에 이름을 쓰지 않고 목록에만 보인다.
      return { key, title: / \d+$/.test(page.title) ? '' : page.title, name: page.title, label: page.title, kind: 'art', ids, group: key, all: ids };
    }),
    ...assets.pages().filter((name) => name !== MADE).flatMap((name) => split(`c:${name}`, name, 'custom', arranged(own.filter((asset) => asset.page === name).map((asset) => asset.id), order[`c:${name}`]), PER_PAGE)),
  ];
}
/** 이만큼(px) 옆으로 밀면 넘긴다. 빠르게 튕기면 더 짧아도 된다. */
const SWIPE = 45;
const QUICK_SWIPE = 28;
/** 0은 '옮긴 적 없음'이라 가장 앞자리는 이 값이다. */
const MIN_AT = 0.001;
const MARK_COLORS = ['#ff8fa8', '#ffb74d', '#ffe066', '#8fd18f', '#7ec8ff', '#b39ddb'];

const Rings = () => (
  <div className="rings" aria-hidden>
    {Array.from({ length: 8 }, (_, i) => (
      <span key={i} />
    ))}
  </div>
);

/** 이보다 짧게(ms) 왼쪽으로 튕기면 표지를 넘긴다. 더 길면 책을 옮긴 것이다. */
const FLICK = 250;

/** 인덱스 자리(0~1)를 변 위의 위치(%)로 */
const ALONG = 82;

/** 다이어리 밖으로 튀어나온 인덱스. 끌어서 위·오른쪽·아래 변의 원하는 자리로 옮긴다. */
function Tabs({ book, marks, closed, small, onChange, onOpen }: { book: Leaf[]; marks: Prefs['bookmarks']; closed: boolean; small: boolean; onChange(marks: Prefs['bookmarks']): void; onOpen(page: number): void }) {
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
function freeSpot(marks: Prefs['bookmarks']) {
  const taken = Object.values(marks).filter((mark) => mark.side === 'right').map((mark, i) => mark.at || i / 5);
  return [MIN_AT, 0.2, 0.4, 0.6, 0.8, 1].find((at) => taken.every((other) => Math.abs(other - at) > 0.15)) ?? 1;
}

interface Props {
  spot: Spot | null;
  onMove(spot: Spot): void;
  cover: string;
  onCover(cover: string): void;
  marks: Prefs['bookmarks'];
  onMarks(marks: Prefs['bookmarks']): void;
  order: Prefs['order'];
  onOrder(order: Prefs['order']): void;
  onPick(art: string): void;
  onError(message: string): void;
}

export function StickerBinder({ spot, onMove, cover, onCover, marks, onMarks, order, onOrder, onPick, onError }: Props) {
  const [saved] = useState(loadView);
  const [view, setView] = useState<View>(saved.view);
  const open = view === 'open' || view === 'mini';
  const [spread, setSpread] = useState(saved.spread);
  // 새로고침해도 펼친 모습과 보던 장이 그대로다.
  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, JSON.stringify({ view, spread }));
    } catch (cause) {
      console.warn('스티커북 모습을 저장하지 못했습니다.', cause);
    }
  }, [view, spread]);
  /** 꾹 눌러 지우기 단추가 뜬 스티커 */
  const [doomed, setDoomed] = useState<string | null>(null);
  /** 꾹 누른 손을 떼는 것은 붙이기가 아니다 */
  const held = useRef(false);
  /** 내 이미지를 즉석사진 틀에 넣어 붙인다 */
  const [framed, setFramed] = useState(false);
  /** 고르기 창이 닫힐 때까지 입력 요소를 붙잡아 둔다 */
  const picking = useRef<HTMLInputElement | null>(null);
  useSyncExternalStore(assets.subscribe, assets.version);
  /** 스티커 만들기 창. 값은 처음에 적어 둘 장 이름 */
  const [making, setMaking] = useState<string | null>(null);

  /** 닫힌 책의 표지. 펼칠 때 책장처럼 넘긴다. */
  const body = useRef<HTMLDivElement>(null);
  const lifting = useRef<HTMLElement | null>(null);
  const pressed = useRef<{ x: number; y: number; time: number } | null>(null);
  /** 튕겨 넘긴 것은 옮기기가 아니다 */
  const flicked = useRef(false);
  const openBook = (element: HTMLElement) => {
    lifting.current = clonePage(element);
    setView('open');
  };
  /** 손으로 덮는 중인 펼친 책의 모습 */
  const closing = useRef<{ copy: HTMLElement; width: number; height: number } | null>(null);
  const shutCover = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const from = closing.current;
    closing.current = null;
    const face = shutCover.current;
    if (view === 'shut' && from && face) closeCover(face, from.copy, from.width, from.height);
  }, [view]);
  useLayoutEffect(() => {
    const face = lifting.current;
    if (view !== 'open' || !face || !body.current) return;
    lifting.current = null;
    openCover(body.current, face);
  }, [view]);

  /** 이름을 고치는 중인 장의 이름표 */
  const [renaming, setRenaming] = useState<string | null>(null);
  const rename = (from: string, typed: string) => {
    setRenaming(null);
    const to = typed.trim().slice(0, 20);
    if (!to || to === from) return;
    if (to === MADE || assets.pages().includes(to)) return onError(`'${to}' 장이 이미 있어요. 다른 이름을 써 주세요.`);
    assets.renamePage(from, to).then(
      () => {
        // 인덱스와 바꿔 둔 순서도 새 이름을 따라간다.
        const moved = (key: string) => (key === `c:${from}` || (key.startsWith(`c:${from}#`) && /^\d+$/.test(key.slice(from.length + 3))) ? `c:${to}${key.slice(from.length + 2)}` : key);
        const rekey = <T,>(record: Record<string, T>) => Object.fromEntries(Object.entries(record).map(([key, value]) => [moved(key), value]));
        onMarks(rekey(marks));
        onOrder(rekey(order));
      },
      (cause: unknown) => onError(`이름을 바꾸지 못했습니다. ${cause}`),
    );
  };

  const book = leaves(order);
  const spreads = Math.ceil(book.length / 2);
  const shown = Math.min(spread, spreads - 1);

  useEffect(() => {
    if (view === 'icon') return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setView('icon');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view]);

  const paper = useRef<HTMLDivElement>(null);
  const leaving = useRef<{ copy: HTMLElement; direction: number } | null>(null);
  const turnTo = (next: number) => {
    if (next < 0 || next >= spreads || next === shown) return;
    setDoomed(null);
    finishFlip();
    const copy = clonePage(paper.current!);
    coverWith(copy, paper.current!);
    leaving.current = { copy, direction: Math.sign(next - shown) };
    setSpread(next);
  };
  useLayoutEffect(() => {
    const turning = leaving.current;
    if (!turning) return;
    leaving.current = null;
    requestAnimationFrame(() => paper.current && flip(turning.copy, paper.current, turning.direction));
  }, [spread]);

  /**
   * 펼친 장 위에서 옆으로 밀면 넘긴다. 첫 장에서 오른쪽으로, 끝 장에서 왼쪽으로 밀면 큰 표지로 덮는다.
   * 책 밖에 놓으면 스티커 끌어다 붙이기다.
   */
  const swipe = (event: React.PointerEvent) => {
    const target = event.target as Element;
    if (!target.closest('.pick')) held.current = false;
    // 링은 책을 잡아 옮기는 곳이다.
    if (target.closest('.rings')) return;
    const fromSticker = !!target.closest('.pick');
    const { pointerId, clientX, clientY, timeStamp } = event;
    // 브라우저가 중간에 가로채도(pointercancel) 마지막 자리로 판단한다.
    const last = { x: clientX, y: clientY };
    const move = (next: PointerEvent) => {
      if (next.pointerId === pointerId) Object.assign(last, { x: next.clientX, y: next.clientY });
    };
    const end = (next: PointerEvent) => {
      if (next.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      if (next.type === 'pointerup') move(next);
      // 꾹 눌러 옮기는 중이면 넘기지 않는다.
      if (held.current) return;
      const bounds = paper.current?.getBoundingClientRect();
      if (!bounds) return;
      const [dx, dy] = [last.x - clientX, last.y - clientY];
      const within = last.x >= bounds.left && last.x <= bounds.right && last.y >= bounds.top && last.y <= bounds.bottom;
      const need = next.timeStamp - timeStamp < FLICK ? QUICK_SWIPE : SWIPE;
      // 스티커를 책 밖으로 끌어낸 것은 붙이기다.
      if ((fromSticker && !within) || Math.abs(dx) < need || Math.abs(dx) < Math.abs(dy) * 1.1) return;
      const turned = shown + (dx < 0 ? 1 : -1);
      if (turned < 0 || turned >= spreads) {
        finishFlip();
        setDoomed(null);
        // 첫 장에서 덮을 때는 책장처럼 넘어와 표지가 된다.
        const open = body.current;
        if (turned < 0 && open) closing.current = { copy: clonePage(open), width: open.offsetWidth, height: open.offsetHeight };
        setView('shut');
      } else turnTo(turned);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  const openAt = (page: number) => {
    setSpread(Math.floor(page / 2));
    setView('open');
  };
  const setMark = (page: string, mark: Mark | null) => {
    const next = { ...marks };
    if (mark) next[page] = mark;
    else delete next[page];
    onMarks(next);
  };
  const addImage = (kind: 'sticker' | 'cover') => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = () => {
      const chosen = input.files?.[0];
      if (!chosen) return;
      assets.add(chosen, kind).then(
        (id) => kind === 'cover' && onCover(id),
        (cause: unknown) => onError(cause instanceof Error ? cause.message : '이미지를 넣지 못했습니다.'),
      );
    };
    picking.current = input;
    input.click();
  };

  /**
   * 누른 채 가만히 있으면 스티커가 들린다. 그대로 끌면 자리를 바꾸고,
   * 끌지 않고 떼면 내 스티커(asset)에는 지우기 단추가 뜬다.
   */
  const hold = (event: React.PointerEvent<HTMLElement>, asset: string | undefined) => {
    const { pointerId, clientX, clientY } = event;
    const button = event.currentTarget;
    let moved = false;
    held.current = false;
    const timer = window.setTimeout(() => {
      if (moved) return;
      held.current = true;
      button.classList.add('lifted');
    }, HOLD);
    // 들린 동안에는 손가락 끌기가 장 스크롤이 되지 않게 한다.
    const still = (next: TouchEvent) => {
      if (held.current && next.cancelable) next.preventDefault();
    };
    const move = (next: PointerEvent) => {
      if (next.pointerId === pointerId && Math.hypot(next.clientX - clientX, next.clientY - clientY) >= 10) moved = true;
    };
    const end = (next: PointerEvent) => {
      if (next.pointerId !== pointerId) return;
      clearTimeout(timer);
      button.classList.remove('lifted');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      window.removeEventListener('touchmove', still);
      // 뒤따르는 click이 끝난 뒤에 단추를 바꾼다.
      if (asset && held.current && !moved && next.type === 'pointerup') window.setTimeout(() => setDoomed(asset), 0);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('touchmove', still, { passive: false });
  };

  /** 끌어온 스티커를 같은 묶음의 다른 스티커 위에 놓으면 그 자리로 옮긴다 */
  const place = (leaf: Leaf, id: string, x: number, y: number) => {
    const under = document.elementFromPoint(x, y);
    const target = under?.closest<HTMLElement>('[data-pick]');
    if (target?.dataset.group === leaf.group && target.dataset.pick) onOrder({ ...order, [leaf.group]: moveTo(leaf.all, id, target.dataset.pick) });
    // 책 위에 놓은 것은 다이어리에 붙이지 않는다.
    return !!under?.closest('.binder-open');
  };

  /** asset이 있으면 내 스티커라서 꾹 눌러 지울 수 있다 */
  const sticker = (leaf: Leaf, id: string, art: string, name: string, asset?: string) => {
    const picture = (
      <svg viewBox="-8 -8 116 116" aria-hidden>
        <StickerArt art={art} />
      </svg>
    );
    if (asset && doomed === asset) {
      return (
        // 새 단추로 바꿔야(다른 key) 꾹 누르던 손을 떼는 것이 바로 삭제가 되지 않는다.
        <button
          key={`delete-${asset}`}
          className="pick removing"
          aria-label="이 스티커 삭제"
          onClick={() => {
            setDoomed(null);
            assets.hide(asset).catch((cause) => onError(`삭제하지 못했습니다. ${cause}`));
          }}
        >
          {picture}
          <Trash2 size={16} aria-hidden />
        </button>
      );
    }
    return (
      <button
        key={art}
        className="pick"
        data-pick={id}
        data-group={leaf.group}
        title={name}
        aria-label={`${name} 스티커`}
        onContextMenu={(event) => event.preventDefault()}
        onPointerDown={(event) => {
          setDoomed(null);
          hold(event, asset);
          startPull(event, event.currentTarget.querySelector('svg')!, { type: 'sticker', art }, { held: () => held.current, onDrop: (x, y) => place(leaf, id, x, y) });
        }}
        onClick={(event) => {
          if (!didPull(event) && !held.current) onPick(art);
        }}
      >
        {picture}
      </button>
    );
  };
  const swatch = (id: string) => (
    <button key={id} className="swatch" title={COVERS.find((c) => c.id === id)?.name ?? '내 사진'} aria-label={`${COVERS.find((c) => c.id === id)?.name ?? '내 사진'} 표지`} aria-pressed={id === cover} onClick={() => onCover(id)}>
      <svg viewBox="0 0 200 260" aria-hidden>
        <CoverFill cover={id} width={200} height={260} />
      </svg>
    </button>
  );

  const names = new Map([...ALL_PAGES.flatMap((p) => p.arts), ...LOGO.arts].map((art) => [art.id, art.name]));
  const page = (index: number) => {
    const leaf = book[index];
    if (!leaf) return <section className="binder-page" key={`empty-${index}`} />;
    const mark = marks[leaf.key];
    return (
      <section className="binder-page" key={leaf.key}>
        <header>
          {renaming === leaf.key ? (
            <input
              className="page-name"
              aria-label="장 이름"
              defaultValue={leaf.name}
              maxLength={20}
              autoFocus
              onFocus={(event) => event.target.select()}
              onBlur={(event) => rename(leaf.name, event.target.value)}
              onKeyDown={(event) => {
                // Esc가 스티커북까지 닫지 않게 여기서 멈춘다.
                event.stopPropagation();
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.currentTarget.blur();
                if (event.key === 'Escape') setRenaming(null);
              }}
            />
          ) : (
            <h3 title={leaf.title}>{leaf.title}</h3>
          )}
          {leaf.kind === 'custom' && (
            <button className="more" title="이 장에 더 넣기" aria-label="이 장에 더 넣기" onClick={() => setMaking(leaf.name)}>
              <ImagePlus size={18} aria-hidden />
            </button>
          )}
          {leaf.kind === 'custom' && leaf.name !== MADE && (
            <button className="more" title="장 이름 고치기" aria-label="장 이름 고치기" onClick={() => setRenaming(leaf.key)}>
              <Pencil size={17} aria-hidden />
            </button>
          )}
          {/* 색 고르기는 작게 해서 인덱스 단추 왼쪽에 둔다 */}
          {mark && (
            <div className="mark-colors">
              {MARK_COLORS.map((color) => (
                <button key={color} aria-label={`인덱스 색 ${color}`} aria-pressed={color === mark.color} onClick={() => setMark(leaf.key, { ...mark, color })}>
                  <span style={{ background: color }} />
                </button>
              ))}
            </div>
          )}
          <button
            title="인덱스 붙이기"
            aria-label="인덱스 붙이기"
            aria-pressed={!!mark}
            onClick={() => setMark(leaf.key, mark ? null : { color: MARK_COLORS[index % MARK_COLORS.length], side: 'right', at: freeSpot(marks) })}
          >
            <Bookmark size={18} fill={mark?.color ?? 'none'} aria-hidden />
          </button>
        </header>
        {leaf.kind === 'mine' && (
          <div className="mine-tools">
            <button onClick={() => setMaking('')}>스티커 만들기 (누끼)</button>
            <button onClick={() => addImage('sticker')}>그림 넣기</button>
            <button aria-pressed={framed} onClick={() => setFramed(!framed)}>
              사진 틀 {framed ? '켬' : '끔'}
            </button>
          </div>
        )}
        {leaf.kind === 'cover' ? (
          <div className="covers">
            {leaf.ids.map((id) =>
              id === ADD ? (
                <button key={ADD} className="swatch add" onClick={() => addImage('cover')}>
                  <ImagePlus size={22} aria-hidden />
                  내 사진
                </button>
              ) : (
                swatch(id)
              ),
            )}
          </div>
        ) : (
          // 계획표는 아홉 개가 장을 가득 채운다.
          <div className={leaf.title === '계획' && leaf.kind === 'art' ? 'stickers nine' : 'stickers'}>
            {leaf.ids.map((id) =>
              leaf.kind === 'art' || names.has(id) ? sticker(leaf, id, id, names.get(id)!) : sticker(leaf, id, leaf.kind === 'mine' && framed ? `frame:${id}` : id, leaf.name, id),
            )}
          </div>
        )}
      </section>
    );
  };

  /** 닫힌 책의 겉모습. 작은 아이콘과 펼치기 전의 큰 책이 함께 쓴다. */
  const front = (
    <>
      <svg viewBox="0 0 200 260" aria-hidden>
        <CoverFill cover={cover} width={200} height={260} />
        <rect x={56} y={38} width={104} height={36} rx={14} fill="#fffdf8" />
        <RoundWord text="STICKER" x={108} y={49} height={14} color="#6b6056" />
      </svg>
      <Rings />
    </>
  );
  const close = (
    <button className="shut" aria-label="스티커 다이어리 닫기" onClick={() => setView('icon')}>
      <X size={18} aria-hidden />
    </button>
  );
  // 펼쳤을 때는 표지 테두리와 링을 잡아 옮긴다. 작아졌거나 닫혀 있으면 어디를 잡아도 된다.
  const grips = view === 'open' ? '.binder-page, .turn, .shut, .binder-small, .tab, .jump, .jump-list' : view === 'shut' ? '.tab, .shut' : '.tab, .shut, .binder-small';

  return (
    <Floating
      spot={spot}
      fallback={{ x: 0.003, y: 0.095 }}
      onMove={(next) => {
        if (!flicked.current) onMove(next);
        flicked.current = false;
      }} className={`binder-${view === 'icon' ? 'closed' : view}`} label="스티커 다이어리" canDrag={(element) => !element.closest(grips)}>
      {view === 'icon' && (
        <button className="binder-cover" aria-label="스티커 다이어리 열기" onClick={() => setView('shut')}>
          {front}
        </button>
      )}
      {view === 'shut' && (
        <>
          <button
            ref={shutCover}
            className="binder-cover big"
            aria-label="스티커 다이어리 펼치기"
            onClick={(event) => openBook(event.currentTarget)}
            // 책장처럼 왼쪽으로 튕겨도 열린다.
            onPointerDown={(event) => {
              flicked.current = false;
              pressed.current = { x: event.clientX, y: event.clientY, time: event.timeStamp };
            }}
            onPointerUp={(event) => {
              const from = pressed.current;
              pressed.current = null;
              if (!from || event.timeStamp - from.time > FLICK) return;
              const [dx, dy] = [event.clientX - from.x, event.clientY - from.y];
              if (dx > -30 || -dx < Math.abs(dy) * 1.3) return;
              flicked.current = true;
              openBook(event.currentTarget);
            }}
          >
            {front}
          </button>
          {close}
        </>
      )}
      {open && (
        <>
          <div className="binder-body" ref={body}>
            <svg className="binder-skin" viewBox="0 0 200 130" preserveAspectRatio="none" aria-hidden>
              <CoverFill cover={cover} width={200} height={130} />
            </svg>
            <div className="binder-paper" ref={paper} onPointerDown={swipe}>
              {page(shown * 2)}
              <Rings />
              {page(shown * 2 + 1)}
            </div>
            <button className="turn prev" aria-label="이전 장" disabled={shown === 0} onClick={() => turnTo(shown - 1)}>
              <ChevronLeft aria-hidden />
            </button>
            <button className="turn next" aria-label="다음 장" disabled={shown === spreads - 1} onClick={() => turnTo(shown + 1)}>
              <ChevronRight aria-hidden />
            </button>
            <PageMenu
              value={shown}
              labels={Array.from({ length: spreads }, (_, i) => book.slice(i * 2, i * 2 + 2).map((leaf) => leaf.label).join(' / '))}
              onChange={(next) => {
                setDoomed(null);
                setSpread(next);
              }}
            />
          </div>
          {view === 'mini' && <button className="binder-restore" aria-label="스티커 다이어리 다시 키우기" onClick={() => setView('open')} />}
          <button className="binder-small" aria-label={view === 'mini' ? '스티커 다이어리 키우기' : '스티커 다이어리 작게'} onClick={() => setView(view === 'mini' ? 'open' : 'mini')}>
            {view === 'mini' ? <Maximize2 size={16} aria-hidden /> : <Minus size={18} aria-hidden />}
          </button>
          {close}
        </>
      )}
      <Tabs book={book} marks={marks} closed={!open} small={view === 'icon'} onChange={onMarks} onOpen={openAt} />
      {making !== null && (
        <StickerMaker
          pages={assets.pages().filter((name) => name !== MADE)}
          initial={making}
          onClose={() => setMaking(null)}
          onMake={async (pieces, name) => {
            // '내 스티커'는 올가미로 만든 것이 모이는 장이라 새 장 이름으로는 쓰지 않는다(그 장의 '더 넣기'는 가능).
            if (name === MADE && making !== MADE) throw new Error(`'${MADE}'는 올가미로 만든 스티커가 모이는 장 이름이에요. 다른 이름을 써 주세요.`);
            await assets.addPieces(pieces, name);
            // 새 스티커가 놓인 장(그 이름의 마지막 장)을 펼친다.
            setSpread(Math.floor(leaves(order).map((leaf) => leaf.group).lastIndexOf(`c:${name}`) / 2));
          }}
        />
      )}
    </Floating>
  );
}
