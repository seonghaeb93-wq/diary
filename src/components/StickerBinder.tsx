// 8공 스티커 다이어리. 닫힌 모습으로 놓여 있고, 누르면 펼쳐져 장마다 스티커를 고른다.
import { Bookmark, ChevronLeft, ChevronRight, ImagePlus, X } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { COVERS, CoverFill } from '../covers';
import { ART_PAGES } from '../decor/art';
import { StickerArt } from '../decor/DecorShapes';
import { assets } from '../store/assets';
import type { Bookmark as Mark, Prefs, Spot } from '../store/backupFormat';
import { Floating } from './Floating';

/** 장 순서: 기본 스티커 장들, 내 이미지, 표지 고르기 */
const OWN = ART_PAGES.length;
const COVER = OWN + 1;
const TITLES = [...ART_PAGES.map((page) => page.title), '내 이미지', '표지'];
const MARK_COLORS = ['#ff8fa8', '#ffb74d', '#ffe066', '#8fd18f', '#7ec8ff', '#b39ddb'];

const Rings = () => (
  <div className="rings" aria-hidden>
    {Array.from({ length: 8 }, (_, i) => (
      <span key={i} />
    ))}
  </div>
);

/** 다이어리 밖으로 튀어나온 인덱스. 끌어서 위치를 바꾼다. */
function Tabs({ marks, onMove, onOpen }: { marks: Prefs['bookmarks']; onMove(page: string, mark: Mark): void; onOpen(page: number): void }) {
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  return Object.entries(marks).map(([page, mark]) => (
    <button
      key={page}
      className={`tab ${mark.side}`}
      style={{ background: mark.color, [mark.side === 'right' ? 'top' : 'left']: `${3 + mark.at * 82}%` }}
      aria-label={`${TITLES[Number(page)]} 인덱스`}
      onPointerDown={(event) => {
        event.stopPropagation();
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
        const along = side === 'right' ? y : x;
        onMove(page, { ...mark, side, at: Math.max(0, Math.min(1, (along - 0.03) / 0.82)) });
      }}
      onClick={(event) => {
        event.stopPropagation();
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
  /** 고르기 창이 닫힐 때까지 입력 요소를 붙잡아 둔다 */
  const picking = useRef<HTMLInputElement | null>(null);
  useSyncExternalStore(assets.subscribe, assets.version);

  // 펼쳐 둔 동안의 Esc·화살표는 이 다이어리의 것이다. 뒤의 책장은 넘어가지 않게 한다.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === 'Escape') setOpen(false);
      else if (event.key === 'ArrowRight') setSpread((s) => Math.min(Math.ceil(TITLES.length / 2) - 1, s + 1));
      else if (event.key === 'ArrowLeft') setSpread((s) => Math.max(0, s - 1));
      else return;
      event.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open]);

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
  const pick = (art: string) => {
    onPick(art);
    setOpen(false);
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
    <button key={art} className="pick" title={name} aria-label={`${name} 스티커`} onClick={() => pick(art)}>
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

  const page = (index: number) => {
    const mark = marks[index];
    return (
      <section className="binder-page" key={index}>
        <header>
          <h3>{TITLES[index]}</h3>
          <button
            title="인덱스 붙이기"
            aria-label="인덱스 붙이기"
            aria-pressed={!!mark}
            onClick={() => setMark(String(index), mark ? null : { color: MARK_COLORS[index % MARK_COLORS.length], side: 'right', at: (index % 6) / 5 })}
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
          {index < OWN && ART_PAGES[index].arts.map((art) => sticker(art.id, art.name))}
          {index === OWN && (
            <>
              {assets.list('sticker').map((asset) =>
                tidying ? (
                  <button key={asset.id} className="pick removing" aria-label="내 이미지 목록에서 빼기" onClick={() => assets.hide(asset.id)}>
                    <svg viewBox="-8 -8 116 116" aria-hidden>
                      <StickerArt art={asset.id} />
                    </svg>
                    <X size={16} aria-hidden />
                  </button>
                ) : (
                  sticker(asset.id, '내 이미지')
                ),
              )}
              <button className="pick add" onClick={() => addImage('sticker')}>
                <ImagePlus size={24} aria-hidden />
                그림 넣기
              </button>
              {assets.list('sticker').length > 0 && (
                <button className="pick add" aria-pressed={tidying} onClick={() => setTidying(!tidying)}>
                  {tidying ? '정리 끝' : '목록 정리'}
                </button>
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

  const spreads = Math.ceil(TITLES.length / 2);

  return (
    <>
      <Floating spot={spot} fallback={{ x: 0.003, y: 0.115 }} onMove={onMove} className="binder-closed" label="스티커 다이어리">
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
        <Tabs marks={marks} onMove={setMark} onOpen={openAt} />
      </Floating>

      {open && (
        <div className="binder-shade" onClick={() => setOpen(false)}>
          <div className="binder-open" role="dialog" aria-label="스티커 다이어리" onClick={(event) => event.stopPropagation()}>
            <svg className="binder-skin" viewBox="0 0 200 130" preserveAspectRatio="none" aria-hidden>
              <CoverFill cover={cover} width={200} height={130} />
            </svg>
            <div className="binder-paper">
              {page(spread * 2)}
              <Rings />
              {page(spread * 2 + 1)}
            </div>
            <button className="turn prev" aria-label="이전 장" disabled={spread === 0} onClick={() => setSpread(spread - 1)}>
              <ChevronLeft aria-hidden />
            </button>
            <button className="turn next" aria-label="다음 장" disabled={spread === spreads - 1} onClick={() => setSpread(spread + 1)}>
              <ChevronRight aria-hidden />
            </button>
            <button className="shut" aria-label="스티커 다이어리 닫기" onClick={() => setOpen(false)}>
              <X size={18} aria-hidden />
            </button>
            <Tabs marks={marks} onMove={setMark} onOpen={openAt} />
          </div>
        </div>
      )}
    </>
  );
}
