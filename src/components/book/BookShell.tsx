// 8공 책의 겉틀: 작은 아이콘, 닫힌 책, 펼친 책, 넘기는 단추, 인덱스. 안쪽 장은 page()가 그린다.
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { CoverFill } from '../../covers';
import type { Prefs, Spot } from '../../store/backupFormat';
import { Floating } from '../Floating';
import { PageMenu } from '../PageMenu';
import { RoundWord } from '../RoundWord';
import { Tabs } from './Tabs';
import { FLICK, type BookState } from './useBook';

export const Rings = () => (
  <div className="rings" aria-hidden>
    {Array.from({ length: 8 }, (_, i) => (
      <span key={i} />
    ))}
  </div>
);

interface Props {
  /** 사람에게 보이는 이름. 단추 이름에도 쓴다 */
  name: string;
  /** 표지에 적는 영문 */
  word: string;
  cover: string;
  spot: Spot | null;
  onMove(spot: Spot): void;
  marks: Prefs['bookmarks'];
  onMarks(marks: Prefs['bookmarks']): void;
  /** 책의 모든 장. label은 장 고르기 목록에 적는다 */
  book: { key: string; name: string; label: string }[];
  shell: BookState;
  /** 책마다 따로 꾸미는 클래스 */
  extra?: string;
  /** 처음 놓이는 자리 */
  fallback?: Spot;
  /** 장 고르기 목록에 한 번에 보이는 줄 수. 없으면 화면이 허락하는 만큼 */
  menuRows?: number;
  /** 크게 볼 수 있는 책이면, 지금 큰지와 바꾸는 방법 */
  big?: { on: boolean; set(on: boolean): void };
  /** index번째 장의 내용 */
  page(index: number): ReactNode;
  children?: ReactNode;
}

export function BookShell({ name, word, cover, spot, onMove, marks, onMarks, book, shell, extra, fallback = { x: 0.003, y: 0.095 }, page, menuRows, big, children }: Props) {
  const { view, setView, open, shown, spreads, body, paper, shutCover, pressed, flicked, openBook, turnTo, swipe, openAt, goTo } = shell;
  const front = (
    <>
      <svg viewBox="0 0 200 260" aria-hidden>
        <CoverFill cover={cover} width={200} height={260} />
        <rect x={56} y={38} width={104} height={36} rx={14} fill="#fffdf8" />
        <RoundWord text={word} x={108} y={49} height={14} color="#6b6056" />
      </svg>
      <Rings />
    </>
  );
  const close = (
    <button className="shut" aria-label={`${name} 닫기`} onClick={() => setView('icon')}>
      <X size={18} aria-hidden />
    </button>
  );
  // 펼쳤을 때는 표지 테두리와 링을 잡아 옮긴다. 작아졌거나 닫혀 있으면 어디를 잡아도 된다.
  const grips = view === 'open' ? '.binder-page, .turn, .shut, .binder-small, .binder-big, .tab, .jump, .jump-list' : view === 'shut' ? '.tab, .shut' : '.tab, .shut, .binder-small';

  return (
    <Floating
      spot={spot}
      fallback={fallback}
      onMove={(next) => {
        if (!flicked.current) onMove(next);
        flicked.current = false;
      }} className={`binder-${view === 'icon' ? 'closed' : view}${extra ? ` ${extra}` : ''}${big?.on ? ' big' : ''}`} label={name} canDrag={(element) => !(big?.on && view === 'open') && !element.closest(grips)}>
      {view === 'icon' && (
        <button className="binder-cover" aria-label={`${name} 열기`} onClick={() => setView('shut')}>
          {front}
        </button>
      )}
      {view === 'shut' && (
        <>
          <button
            ref={shutCover}
            className="binder-cover big"
            aria-label={`${name} 펼치기`}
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
              onChange={goTo}
              rows={menuRows}
            />
          </div>
          {view === 'mini' && <button className="binder-restore" aria-label={`${name} 다시 키우기`} onClick={() => setView('open')} />}
          {big && view === 'open' && !big.on && (
            <button className="binder-small binder-big" aria-label={`${name} 크게`} onClick={() => big.set(true)}>
              <Maximize2 size={16} aria-hidden />
            </button>
          )}
          <button
            className="binder-small"
            aria-label={`${name} ${view === 'mini' ? '키우기' : big?.on ? '원래 크기' : '작게'}`}
            onClick={() => (view === 'mini' ? setView('open') : big?.on ? big.set(false) : setView('mini'))}
          >
            {view === 'mini' ? <Maximize2 size={16} aria-hidden /> : <Minimize2 size={16} aria-hidden />}
          </button>
          {close}
        </>
      )}
      <Tabs book={book} marks={marks} closed={!open} small={view === 'icon'} onChange={onMarks} onOpen={openAt} />
      {children}
    </Floating>
  );
}
