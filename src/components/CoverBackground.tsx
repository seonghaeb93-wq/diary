import { CoverFill } from '../covers';
import { RoundWord } from './RoundWord';

/** 닫힌 책의 앞표지 (800×1000) */
export function CoverBackground({ cover, year }: { cover: string; year: number }) {
  return (
    <g>
      <CoverFill cover={cover} width={800} height={1000} />
      {/* 책등 */}
      <rect width={34} height={1000} fill="#000" opacity={0.14} />
      <rect x={34} width={5} height={1000} fill="#fff" opacity={0.5} />
      <rect x={210} y={190} width={420} height={230} rx={18} fill="#fffdf8" />
      <rect x={224} y={204} width={392} height={202} rx={10} fill="none" stroke="#b9ad9a" strokeWidth={2} strokeDasharray="8 7" />
      <RoundWord text={String(year)} x={420} y={245} height={66} color="#5d534a" slant={5} />
      <text x={420} y={365} fontSize={30} letterSpacing={14} textAnchor="middle" fill="#8a7f73">
        DIARY
      </text>
    </g>
  );
}
