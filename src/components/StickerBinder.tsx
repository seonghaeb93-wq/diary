// 8공 스티커 다이어리. 놓인 자리에서 펼쳐지고, 펼친 채로 다이어리에 붙인다.
import { Bookmark, ChevronLeft, ChevronRight, ImagePlus, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { COVERS, CoverFill } from '../covers';
import { ALL_PAGES } from '../decor/catalog';
import { StickerArt } from '../decor/DecorShapes';
import { assets } from '../store/assets';
import type { Bookmark as Mark, Prefs, Spot } from '../store/backupFormat';
import { clonePage, coverWith, finishFlip, flip } from './flip';
import { Floating } from './Floating';
import { StickerMaker } from './StickerMaker';
import { didPull, startPull } from './pull';

/** 한 장에 세 묶음씩 담는다. 그림이 작아져 여러 개가 한눈에 보인다. */
const SHEETS = Array.from({ length: Math.ceil(ALL_PAGES.length / 3) }, (_, i) => {
  const group = ALL_PAGES.slice(i * 3, i * 3 + 3);
  return { title: group.map((page) => page.title).join('·'), arts: group.flatMap((page) => page.arts) };
});

/** 장 순서: 기본 스티커 장들, 내 이미지, 표지 고르기, 내가 만든 장들 */
const OWN = SHEETS.length;
const COVER = OWN + 1;
const FIXED = [...SHEETS.map((sheet) => sheet.title), '내 이미지', '표지'];
/** 이만큼(px) 옆으로 밀면 넘긴다 */
const SWIPE = 50;
const MARK_COLORS = ['#ff8fa8', '#ffb74d', '#ffe066', '#8fd18f', '#7ec8ff', '#b39ddb'];

const Rings = () => (
  <div className="rings" aria-hidden>
    {Array.from({ length: 8 }, (_, i) => (
      <span key={i} />
    ))}
  </div>
);

/** 다이어리 밖으로 튀어나온 인덱스. 끌어서 위·오른쪽·아래 변으로 옮긴다. */
function Tabs({ titles, marks, onMove, onOpen }: { titles: string[]; marks: Prefs['bookmarks']; onMove(page: string, mark: Mark): void; onOpen(page: number): void }) {
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  // 붙인 순서와 상관없이, 앞 장의 인덱스가 변의 앞쪽(위·왼쪽)에 온다.
  const sorted = Object.entries(marks).sort(([a], [b]) => Number(a) - Number(b));
  const place = (page: string, side: Mark['side']) => {
    const same = sorted.filter(([, mark]) => mark.side === side);
    return same.findIndex(([other]) => other === page) / Math.max(5, same.length - 1);
  };

  return sorted.map(([page, mark]) => (
    <button
      key={page}
      className={`tab ${mark.side}`}
      // 겹칠 만큼 많으면 앞 장 것이 위에 보인다.
      style={{ background: mark.color, zIndex: titles.length - Number(page), [mark.side === 'right' ? 'top' : 'left']: `${3 + place(page, mark.side) * 82}%` }}
      title={titles[Number(page)]}
      aria-label={`${titles[Number(page)]} 인덱스`}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, moved: false };
      }}
      onPointerMove={(event) => {
        const d = drag.current;
        if (!d || !event.buttons) return;
        if (!d.moved && Math.hypot(event.clientX - d.x, event.clientY - d.y) < 8) return;
        d.moved = true;
        // 가장 가까운 가장자리(위·오른쪽·아래)를 따라 붙는다.
        const book = event.currentTarget.parentElement!.getBoundingClientRect();
        const x = (event.clientX - book.left) / book.width;
        const y = (event.clientY - book.top) / book.height;
        const distances = [
          ['top', Math.abs(y) * book.height],
          ['right', Math.abs(1 - x) * book.width],
          ['bottom', Math.abs(1 - y) * book.height],
        ] as const;
        const side = [...distances].sort((a, b) => a[1] - b[1])[0][0];
        // 변만 고른다. 변 안의 자리는 장 순서가 정한다.
        if (side !== mark.side) onMove(page, { ...mark, side });
      }}
      onClick={() => {
        if (!drag.current?.moved) onOpen(Number(page));
        drag.current = null;
      }}
    />
  ));
}

interface Props {
  spot: Spot | null;
  onMove(spot: Spot): void;
  cover: string;
  onCover(cover: string): void;
  marks: Prefs['bookmarks'];
  onMarks(marks: Prefs['bookmarks']): void;
  onPick(art: string): void;
  onError(message: string): void;
}

export function StickerBinder({ spot, onMove, cover, onCover, marks, onMarks, onPick, onError }: Props) {
  const [open, setOpen] = useState(false);
  const [spread, setSpread] = useState(0);
  /** 내 이미지를 목록에서 빼는 중 */
  const [tidying, setTidying] = useState(false);
  /** 내 이미지를 즉석사진 틀에 넣어 붙인다 */
  const [framed, setFramed] = useState(false);
  /** 고르기 창이 닫힐 때까지 입력 요소를 붙잡아 둔다 */
  const picking = useRef<HTMLInputElement | null>(null);
  useSyncExternalStore(assets.subscribe, assets.version);
  /** 스티커 만들기 창. 값은 처음에 적어 둘 장 이름 */
  const [making, setMaking] = useState<string | null>(null);

  const mine = assets.pages();
  const titles = [...FIXED, ...mine];
  const spreads = Math.ceil(titles.length / 2);
  const shown = Math.min(spread, spreads - 1);

  /** 내가 만든 장이 생기거나 없어져 번호가 밀려도 인덱스는 같은 장에 남긴다 */
  const keepMarks = () => {
    const after = [...FIXED, ...assets.pages()];
    const next: Prefs['bookmarks'] = {};
    for (const [page, mark] of Object.entries(marks)) {
      const index = Number(page) < FIXED.length ? Number(page) : after.indexOf(titles[Number(page)]);
      if (index >= 0) next[index] = mark;
    }
    onMarks(next);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const paper = useRef<HTMLDivElement>(null);
  const leaving = useRef<{ copy: HTMLElement; direction: number } | null>(null);
  const turnTo = (next: number) => {
    if (next < 0 || next >= spreads || next === shown) return;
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

  /** 펼친 장 위에서 옆으로 밀면 넘긴다. 책 밖에 놓으면 스티커 끌어다 붙이기다. */
  const swipe = (event: React.PointerEvent) => {
    const { pointerId, clientX, clientY } = event;
    const end = (next: PointerEvent) => {
      if (next.pointerId !== pointerId) return;
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      const bounds = paper.current?.getBoundingClientRect();
      if (next.type !== 'pointerup' || !bounds) return;
      const [dx, dy] = [next.clientX - clientX, next.clientY - clientY];
      const within = next.clientX >= bounds.left && next.clientX <= bounds.right && next.clientY >= bounds.top && next.clientY <= bounds.bottom;
      if (within && Math.abs(dx) >= SWIPE && Math.abs(dx) > Math.abs(dy) * 1.3) turnTo(shown + (dx < 0 ? 1 : -1));
    };
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  const openAt = (page: number) => {
    setSpread(Math.floor(page / 2));
    setOpen(true);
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

  const sticker = (art: string, name: string) => (
    <button
      key={art}
      className="pick"
      title={name}
      aria-label={`${name} 스티커`}
      onPointerDown={(event) => startPull(event, event.currentTarget.querySelector('svg')!, { type: 'sticker', art })}
      onClick={(event) => {
        if (!didPull(event)) onPick(art);
      }}
    >
      <svg viewBox="-8 -8 116 116" aria-hidden>
        <StickerArt art={art} />
      </svg>
    </button>
  );
  const swatch = (id: string, name: string) => (
    <button key={id} className="swatch" title={name} aria-label={`${name} 표지`} aria-pressed={id === cover} onClick={() => onCover(id)}>
      <svg viewBox="0 0 200 260" aria-hidden>
        <CoverFill cover={id} width={200} height={260} />
      </svg>
    </button>
  );

  const own = assets.list('sticker');
  const loose = own.filter((asset) => !asset.page);
  const page = (index: number) => {
    if (index >= titles.length) return <section className="binder-page" key={index} />;
    const mark = marks[index];
    return (
      <section className="binder-page" key={index}>
        <header>
          <h3 title={titles[index]}>{titles[index]}</h3>
          <button
            title="인덱스 붙이기"
            aria-label="인덱스 붙이기"
            aria-pressed={!!mark}
            onClick={() => setMark(String(index), mark ? null : { color: MARK_COLORS[index % MARK_COLORS.length], side: 'right', at: 0 })}
          >
            <Bookmark size={18} fill={mark?.color ?? 'none'} aria-hidden />
          </button>
        </header>
        {mark && (
          <div className="mark-colors">
            {MARK_COLORS.map((color) => (
              <button key={color} aria-label={`인덱스 색 ${color}`} aria-pressed={color === mark.color} onClick={() => setMark(String(index), { ...mark, color })}>
                <span style={{ background: color }} />
              </button>
            ))}
          </div>
        )}
        <div className={index === COVER ? 'covers' : 'stickers'}>
          {index < OWN && SHEETS[index].arts.map((art) => sticker(art.id, art.name))}
          {index > COVER && (
            <>
              {own
                .filter((asset) => asset.page === titles[index])
                .map((asset) =>
                  tidying ? (
                    <button key={asset.id} className="pick removing" aria-label="이 장에서 빼기" onClick={() => assets.hide(asset.id).then(keepMarks)}>
                      <svg viewBox="-8 -8 116 116" aria-hidden>
                        <StickerArt art={asset.id} />
                      </svg>
                      <X size={16} aria-hidden />
                    </button>
                  ) : (
                    sticker(asset.id, titles[index])
                  ),
                )}
              <button className="pick add" onClick={() => setMaking(titles[index])}>
                <ImagePlus size={20} aria-hidden />
                더 넣기
              </button>
              <button className="pick add" aria-pressed={tidying} onClick={() => setTidying(!tidying)}>
                {tidying ? '끝' : '빼기'}
              </button>
            </>
          )}
          {index === OWN && (
            <>
              <button className="make" onClick={() => setMaking('')}>
                스티커 만들기 (누끼)
              </button>
              {loose.map((asset) =>
                tidying ? (
                  <button key={asset.id} className="pick removing" aria-label="내 이미지 목록에서 빼기" onClick={() => assets.hide(asset.id)}>
                    <svg viewBox="-8 -8 116 116" aria-hidden>
                      <StickerArt art={asset.id} />
                    </svg>
                    <X size={16} aria-hidden />
                  </button>
                ) : (
                  sticker(framed ? `frame:${asset.id}` : asset.id, '내 이미지')
                ),
              )}
              <button className="pick add" onClick={() => addImage('sticker')}>
                <ImagePlus size={24} aria-hidden />
                그림 넣기
              </button>
              {loose.length > 0 && (
                <>
                  <button className="pick add" aria-pressed={framed} onClick={() => setFramed(!framed)}>
                    즉석사진 틀 {framed ? '켬' : '끔'}
                  </button>
                  <button className="pick add" aria-pressed={tidying} onClick={() => setTidying(!tidying)}>
                    {tidying ? '정리 끝' : '목록 정리'}
                  </button>
                </>
              )}
            </>
          )}
          {index === COVER && (
            <>
              {COVERS.map(({ id, name }) => swatch(id, name))}
              {assets.list('cover').map((asset) => swatch(asset.id, '내 사진'))}
              <button className="swatch add" onClick={() => addImage('cover')}>
                <ImagePlus size={22} aria-hidden />
                내 사진
              </button>
            </>
          )}
        </div>
      </section>
    );
  };

  return (
    <Floating
      spot={spot}
      fallback={{ x: 0.003, y: 0.095 }}
      onMove={onMove}
      className={open ? 'binder-open' : 'binder-closed'}
      label="스티커 다이어리"
      // 펼쳤을 때는 표지 테두리와 링을 잡아 옮긴다.
      canDrag={(element) => !element.closest(open ? '.binder-page, .turn, .shut, .tab, .jump' : '.tab')}
    >
      {open ? (
        <>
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
          <select className="jump" aria-label="장 고르기" value={shown} onChange={(event) => setSpread(Number(event.target.value))}>
            {Array.from({ length: spreads }, (_, i) => (
              <option key={i} value={i}>
                {titles.slice(i * 2, i * 2 + 2).join(' / ')}
              </option>
            ))}
          </select>
          <button className="shut" aria-label="스티커 다이어리 닫기" onClick={() => setOpen(false)}>
            <X size={18} aria-hidden />
          </button>
        </>
      ) : (
        <button className="binder-cover" aria-label="스티커 다이어리 열기" onClick={() => setOpen(true)}>
          <svg viewBox="0 0 200 260" aria-hidden>
            <CoverFill cover={cover} width={200} height={260} />
            <rect x={30} y={88} width={156} height={60} rx={8} fill="#fffdf8" />
            <text x={108} y={128} fontSize={32} fontWeight={800} textAnchor="middle" fill="#6b6056">
              STICKER
            </text>
          </svg>
          <Rings />
        </button>
      )}
      <Tabs titles={titles} marks={marks} onMove={setMark} onOpen={openAt} />
      {making !== null && (
        <StickerMaker
          pages={mine}
          initial={making}
          onClose={() => setMaking(null)}
          onMake={async (pieces, name) => {
            await assets.addPieces(pieces, name);
            keepMarks();
            // 만든 장을 펼친다.
            setSpread(Math.floor((FIXED.length + assets.pages().indexOf(name)) / 2));
          }}
        />
      )}
    </Floating>
  );
}
