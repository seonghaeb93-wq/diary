// 책의 몸통: 속지 뒤에 보이는 딱딱한 표지와 옆에 쌓인 종이. 덮은 책은 두께까지 보인다.
import { CoverFill } from '../covers';

const Board = ({ cover }: { cover: string }) => (
  <svg viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice" aria-hidden>
    <CoverFill cover={cover} width={800} height={1000} />
  </svg>
);

/** before, after는 지나간 장과 남은 장의 두께(px) */
export function BookBody({ cover, closed, before, after }: { cover: string; closed: boolean; before: number; after: number }) {
  if (closed) {
    return (
      // 뒤표지 위에 종이 묶음이 놓이고, 그 위를 앞표지가 덮는다.
      <div className="closed-book" aria-hidden>
        <div className="board">
          <Board cover={cover} />
        </div>
        <div className="block" />
      </div>
    );
  }
  return (
    <>
      <div className="board open" style={{ left: -(before + 8), right: -(after + 8) }} aria-hidden>
        <Board cover={cover} />
      </div>
      {before > 0 && <div className="stack left" style={{ width: before }} />}
      {after > 0 && <div className="stack right" style={{ width: after }} />}
    </>
  );
}
