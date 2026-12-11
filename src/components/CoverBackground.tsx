import { CoverFill } from '../covers';

/** 닫힌 책의 앞표지 (800×1000) */
export function CoverBackground({ cover, year }: { cover: string; year: number }) {
  return (
    <g>
      <CoverFill cover={cover} width={800} height={1000} />
      {/* 책등 */}
      <rect width={34} height={1000} fill="#000" opacity={0.14} />
      <rect x={34} width={5} height={1000} fill="#fff" opacity={0.5} />
      <rect x={210} y={250} width={420} height={230} rx={18} fill="#fffdf8" />
      <rect x={224} y={264} width={392} height={202} rx={10} fill="none" stroke="#b9ad9a" strokeWidth={2} strokeDasharray="8 7" />
      <text x={420} y={372} fontSize={96} fontWeight={800} textAnchor="middle" fill="#5d534a">
        {year}
      </text>
      <text x={420} y={425} fontSize={30} letterSpacing={14} textAnchor="middle" fill="#8a7f73">
        DIARY
      </text>
    </g>
  );
}
