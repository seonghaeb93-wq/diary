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
      <rect x={240} y={160} width={360} height={196} rx={16} fill="#fffdf8" />
      <rect x={252} y={172} width={336} height={172} rx={9} fill="none" stroke="#b9ad9a" strokeWidth={2} strokeDasharray="8 7" />
      <RoundWord text={String(year)} x={420} y={207} height={56} color="#5d534a" slant={5} />
      <text x={420} y={312} fontSize={26} letterSpacing={12} textAnchor="middle" fill="#8a7f73">
        DIARY
      </text>
    </g>
  );
}
