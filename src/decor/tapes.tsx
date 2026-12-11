// 마스킹 테이프 무늬. 모두 직접 만든 SVG 패턴이다.
import type { ReactNode } from 'react';

export interface TapeStyle {
  id: string;
  name: string;
  base: string;
  /** 무늬 한 칸의 크기(페이지 좌표) */
  tile: number;
  motif?: ReactNode;
}

const white = '#ffffff';

export const TAPES: TapeStyle[] = [
  { id: 'sky', name: '하늘', base: '#a8dcf5', tile: 16 },
  { id: 'blush', name: '분홍', base: '#ffc4d3', tile: 16 },
  { id: 'butter', name: '버터', base: '#ffe58f', tile: 16 },
  { id: 'kraft', name: '크라프트', base: '#c9a57a', tile: 12, motif: <path d="M0 3h5M6 9h5" stroke="#a9845a" strokeWidth={1} /> },
  { id: 'stripe', name: '줄무늬', base: '#fdf6e8', tile: 14, motif: <path d="M-2 16L16-2M5 23L23 5M-9 9L9-9" stroke="#f29b9b" strokeWidth={4.5} /> },
  { id: 'dot', name: '물방울', base: '#9fd8c4', tile: 16, motif: <><circle cx={4} cy={4} r={3} fill={white} /><circle cx={12} cy={12} r={3} fill={white} /></> },
  { id: 'gingham', name: '체크', base: '#ffffff', tile: 18, motif: <><rect width={9} height={18} fill="#7ec8ff" fillOpacity={0.5} /><rect width={18} height={9} fill="#7ec8ff" fillOpacity={0.5} /></> },
  { id: 'grid', name: '모눈', base: '#fffdf2', tile: 12, motif: <path d="M12 0H0V12" fill="none" stroke="#b7c9dd" strokeWidth={1.4} /> },
  { id: 'flower', name: '꽃', base: '#e5d6f7', tile: 26, motif: <><path d="M13 5a4 4 0 1 1 0 8a4 4 0 1 1 0-8M5 13a4 4 0 1 1 8 0a4 4 0 1 1-8 0M13 13a4 4 0 1 1 8 0a4 4 0 1 1-8 0M13 13a4 4 0 1 1 0 8a4 4 0 1 1 0-8" fill={white} /><circle cx={13} cy={13} r={3} fill="#ffcf4d" /></> },
  { id: 'heart', name: '하트', base: '#fff0f3', tile: 22, motif: <path d="M11 17C3 12 4 6 7.5 6q2.5 0 3.5 3q1-3 3.5-3C18 6 19 12 11 17Z" fill="#ff8fa8" /> },
  { id: 'star', name: '별', base: '#31456e', tile: 24, motif: <path d="M12 5l2 5h5l-4 3.5l1.5 5.5l-4.5-3.2l-4.5 3.2L9 13.5L5 10h5Z" fill="#ffe58f" /> },
  { id: 'lace', name: '레이스', base: '#ffffff', tile: 14, motif: <><circle cx={7} cy={0} r={5} fill="none" stroke="#d9cdbd" strokeWidth={1.5} /><circle cx={7} cy={14} r={5} fill="none" stroke="#d9cdbd" strokeWidth={1.5} /><circle cx={7} cy={7} r={1.6} fill="#d9cdbd" /></> },
];

export const tapeStyle = (id: string) => TAPES.find((tape) => tape.id === id) ?? TAPES[0];

export function TapePattern({ id, tape, angle = 0 }: { id: string; tape: TapeStyle; angle?: number }) {
  return (
    <pattern id={id} width={tape.tile} height={tape.tile} patternUnits="userSpaceOnUse" patternTransform={`rotate(${angle})`}>
      <rect width={tape.tile} height={tape.tile} fill={tape.base} />
      {tape.motif}
    </pattern>
  );
}
