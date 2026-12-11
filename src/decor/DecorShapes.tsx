// 스티커와 테이프를 SVG로 그린다. 페이지, 걸이, 다이어리에서 함께 쓴다.
import { useId } from 'react';
import { assets } from '../store/assets';
import type { DecorItem, Item, StickerItem, TapeItem } from '../tools/types';
import type { Shape } from './art';
import { ART } from './catalog';
import { handles, isDecor } from './geometry';
import { TapePattern, tapeStyle } from './tapes';

function Part({ shape, border }: { shape: Shape; border: boolean }) {
  const opacity = border ? undefined : shape.opacity;
  const paint = border
    ? { fill: '#fff', stroke: '#fff', strokeWidth: (shape.width ?? 0) + 9 }
    : { fill: shape.fill ?? 'none', stroke: shape.stroke ?? 'none', strokeWidth: shape.width };
  if (shape.text) {
    return (
      <text x={shape.x} y={shape.y} fontSize={shape.size} fontWeight={800} textAnchor="middle" fontFamily="system-ui, sans-serif" {...paint} opacity={opacity}>
        {shape.text}
      </text>
    );
  }
  return <path d={shape.d} strokeLinecap="round" strokeLinejoin="round" {...paint} opacity={opacity} />;
}

/** 100×100 크기의 스티커. 흰 테두리를 두른다. */
export function StickerArt({ art }: { art: string }) {
  const builtin = ART.get(art);
  if (builtin?.flat) {
    return (
      <g opacity={0.92}>
        {builtin.shapes.map((shape, i) => (
          <Part key={i} shape={shape} border={false} />
        ))}
      </g>
    );
  }
  // 내 그림을 즉석사진 틀에 넣은 것
  if (art.startsWith('frame:')) {
    const photo = assets.get(art.slice(6));
    if (!photo) return null;
    return (
      <>
        <rect x={9} y={5} width={86} height={96} rx={2} fill="#000" opacity={0.14} />
        <rect x={7} y={2} width={86} height={96} rx={2} fill="#fff" />
        <image href={photo.data} x={13} y={8} width={74} height={70} preserveAspectRatio="xMidYMid slice" />
      </>
    );
  }
  if (builtin) {
    return (
      <>
        <g opacity={0.12} transform="translate(1.5 2.5)">
          {builtin.shapes.map((shape, i) => (
            <path key={i} d={shape.d} fill="#000" stroke="#000" strokeWidth={(shape.width ?? 0) + 9} strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </g>
        {builtin.shapes.map((shape, i) => (
          <Part key={`b${i}`} shape={shape} border />
        ))}
        {builtin.shapes.map((shape, i) => (
          <Part key={i} shape={shape} border={false} />
        ))}
      </>
    );
  }
  const own = assets.get(art);
  return own ? <image href={own.data} width={100} height={100} preserveAspectRatio="xMidYMid meet" /> : null;
}

function StickerView({ item }: { item: StickerItem }) {
  return (
    <g transform={`translate(${item.x} ${item.y}) rotate(${item.rotation}) scale(${item.size / 100}) translate(-50 -50)`}>
      <StickerArt art={item.art} />
    </g>
  );
}

/** 길이 length, 폭 width의 테두리. 양 끝은 손으로 찢은 모양 */
export function tapePath(length: number, width: number): string {
  const half = width / 2;
  const teeth = 5;
  const bite = width * 0.09;
  const right = Array.from({ length: teeth + 1 }, (_, i) => `L${length - (i % 2 ? bite : 0)} ${-half + (width * i) / teeth}`);
  const left = Array.from({ length: teeth + 1 }, (_, i) => `L${i % 2 ? bite : 0} ${half - (width * i) / teeth}`);
  return `M0 ${-half}${right.join('')}${left.join('')}Z`;
}

function TapeView({ item, fill }: { item: TapeItem; fill: string }) {
  const length = Math.hypot(item.x2 - item.x1, item.y2 - item.y1);
  const angle = (Math.atan2(item.y2 - item.y1, item.x2 - item.x1) * 180) / Math.PI;
  return (
    <g transform={`translate(${item.x1} ${item.y1}) rotate(${angle})`}>
      <path d={tapePath(length, item.width)} fill="#000" opacity={0.08} transform="translate(1 2)" />
      <path d={tapePath(length, item.width)} fill={fill} opacity={0.82} />
    </g>
  );
}

function Selection({ item, unit }: { item: DecorItem; unit: number }) {
  const { remove, resize } = handles(item);
  const knob = (at: { x: number; y: number }, color: string, mark: string) => (
    <g transform={`translate(${at.x} ${at.y}) scale(${unit})`}>
      <circle r={13} fill="#fff" stroke={color} strokeWidth={2.5} />
      <path d={mark} stroke={color} strokeWidth={2.5} strokeLinecap="round" fill="none" />
    </g>
  );
  return (
    <g>
      {item.type === 'sticker' ? (
        <rect
          x={item.x - item.size / 2}
          y={item.y - item.size / 2}
          width={item.size}
          height={item.size}
          transform={`rotate(${item.rotation} ${item.x} ${item.y})`}
          fill="none"
          stroke="#3b8fd4"
          strokeWidth={1.5 * unit}
          strokeDasharray={`${6 * unit} ${4 * unit}`}
        />
      ) : (
        <line x1={item.x1} y1={item.y1} x2={item.x2} y2={item.y2} stroke="#3b8fd4" strokeWidth={1.5 * unit} strokeDasharray={`${6 * unit} ${4 * unit}`} />
      )}
      {knob(remove, '#e05260', 'M-4 -4L4 4M4 -4L-4 4')}
      {knob(resize, '#3b8fd4', 'M-4 4L4 -4M0 -4h4v4M0 4h-4v-4')}
    </g>
  );
}

interface Props {
  items: Item[];
  width: number;
  height: number;
  /** 고른 꾸미기. 단추를 함께 그린다. */
  selected: string | null;
  /** 화면 1px이 페이지 좌표로 얼마인지 */
  unit: number;
}

export function DecorLayer({ items, width, height, selected, unit }: Props) {
  const prefix = useId().replace(/:/g, '');
  const decor = items.filter(isDecor);
  // 모르는 무늬 이름은 첫 무늬로 보여 준다.
  const patterns = [...new Set(decor.flatMap((item) => (item.type === 'tape' ? [tapeStyle(item.pattern).id] : [])))];
  const chosen = decor.find((item) => item.id === selected);

  return (
    <>
      <svg className="decor" viewBox={`0 0 ${width} ${height}`}>
        <defs>
          {patterns.map((pattern) => (
            <TapePattern key={pattern} id={`${prefix}-${pattern}`} tape={tapeStyle(pattern)} />
          ))}
        </defs>
        {decor.map((item) =>
          item.type === 'tape' ? (
            <TapeView key={item.id} item={item} fill={`url(#${prefix}-${tapeStyle(item.pattern).id})`} />
          ) : (
            <StickerView key={item.id} item={item} />
          ),
        )}
      </svg>
      {/* 고른 표시는 필기보다 위에 그린다 */}
      {chosen && (
        <svg className="decor-selection" viewBox={`0 0 ${width} ${height}`}>
          <Selection item={chosen} unit={unit} />
        </svg>
      )}
    </>
  );
}
