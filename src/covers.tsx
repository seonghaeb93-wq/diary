// 다이어리 표지 모양. 책 표지와 스티커 다이어리가 함께 쓴다. 모두 직접 만든 SVG 무늬다.
import { useId, useSyncExternalStore } from 'react';
import { TapePattern, type TapeStyle } from './decor/tapes';
import { assets } from './store/assets';

const dot = (cx: number, cy: number, r: number) => <circle cx={cx} cy={cy} r={r} fill="#fff" />;

const styles: TapeStyle[] = [
  { id: 'sky', name: '하늘', base: '#9bd3f3', tile: 60 },
  { id: 'pink', name: '분홍 물방울', base: '#ffc9d6', tile: 54, motif: <>{dot(13, 13, 8)}{dot(40, 40, 8)}</> },
  { id: 'gingham', name: '체크', base: '#fffaf0', tile: 56, motif: <><rect width={28} height={56} fill="#8fbf8f" fillOpacity={0.45} /><rect width={56} height={28} fill="#8fbf8f" fillOpacity={0.45} /></> },
  { id: 'cream', name: '크림 꽃', base: '#fbf0da', tile: 90, motif: <>{[[45, 30], [30, 45], [60, 45], [45, 60]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={13} fill="#ffab91" />)}<circle cx={45} cy={45} r={10} fill="#ffd54f" /></> },
  { id: 'night', name: '밤하늘', base: '#2f3d66', tile: 110, motif: <><path d="M30 14l5 12h13l-10 8l4 13l-12-8l-12 8l4-13l-10-8h13Z" fill="#ffe58f" />{dot(80, 70, 3)}{dot(60, 98, 2)}{dot(95, 25, 2.5)}</> },
  { id: 'kraft', name: '크라프트', base: '#c6a077', tile: 40, motif: <path d="M3 9h14M23 29h12" stroke="#ab855d" strokeWidth={2} /> },
  { id: 'lavender', name: '라벤더 하트', base: '#dccbf3', tile: 70, motif: <path d="M35 52C14 40 17 20 27 20q7 0 8 9q1-9 8-9C53 20 56 40 35 52Z" fill="#fff" fillOpacity={0.85} /> },
  { id: 'mint', name: '민트 줄', base: '#cfeee2', tile: 44, motif: <path d="M0 0v44" stroke="#8fd2bb" strokeWidth={22} /> },
];

export const COVERS = styles.map(({ id, name }) => ({ id, name }));

/** width×height 영역을 표지로 칠한다. svg 안에서 쓴다. 목록에 없는 이름은 내 사진의 id다. */
export function CoverFill({ cover, width, height }: { cover: string; width: number; height: number }) {
  const id = useId().replace(/:/g, '');
  useSyncExternalStore(assets.subscribe, assets.version);
  const photo = assets.get(cover);
  if (photo) return <image href={photo.data} width={width} height={height} preserveAspectRatio="xMidYMid slice" />;
  return (
    <>
      <defs>
        <TapePattern id={id} tape={styles.find((style) => style.id === cover) ?? styles[0]} />
      </defs>
      <rect width={width} height={height} fill={`url(#${id})`} />
    </>
  );
}
