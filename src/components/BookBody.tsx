// 책의 몸통: 속지 뒤에 보이는 딱딱한 표지와 옆에 쌓인 종이. 덮은 책은 두께까지 보인다.
import { CoverFill } from '../covers';

const Board = ({ cover }: { cover: string }) => (
  <svg viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice" aria-hidden>
    <CoverFill cover={cover} width={800} height={1000} />
  </svg>
);

/** 속지와 같은 모양을 조금씩 비켜 겹쳐, 모서리가 둥근 종이 묶음처럼 보이게 한다. depth는 두께(px), side는 -1이면 왼쪽 */
function edges(depth: number, side: -1 | 1) {
  const sheets = Math.max(1, Math.round(depth / 2));
  const step = depth / sheets;
  return Array.from({ length: sheets }, (_, i) => {
    const out = (i + 1) * step;
    // 바깥 장일수록 위아래가 조금 짧아 둥글게 낮아진다.
    const shrink = -(i + 1) * 0.35;
    return `${side * (out - 0.7)}px 0 0 ${shrink}px var(--paper), ${side * out}px 0 0 ${shrink}px #d6d0c4`;
  });
}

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
      <div className="stack" style={{ boxShadow: [...edges(before, -1), ...edges(after, 1)].join(', ') }} aria-hidden />
    </>
  );
}
