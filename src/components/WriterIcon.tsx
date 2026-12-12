// 필기도구 고르기 창의 그림. 심이 위를 보게 세우고, 모양만 봐도 구분되게 그렸다.

/** 둥근 몸통처럼 보이게 양옆을 어둡게, 왼쪽에 빛줄기를 얹는 그늘 */
function Shade({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stopColor="#000" stopOpacity={0.22} />
      <stop offset="0.28" stopColor="#fff" stopOpacity={0.45} />
      <stop offset="0.55" stopColor="#fff" stopOpacity={0} />
      <stop offset="1" stopColor="#000" stopOpacity={0.3} />
    </linearGradient>
  );
}

/** 깎은 나무와 그 끝의 심. lead는 심이 끝나는 높이(클수록 많이 드러남) */
function Sharpened({ wood, color, lead }: { wood: string; color: string; lead: number }) {
  const half = (lead - 2) * (5.5 / 14);
  return (
    <>
      <path d="M12 2L17.5 16q-1.8 2-3.67 0q-1.83 2-3.66 0q-1.87 2-3.67 0Z" fill={wood} />
      <path d={`M12 2L${12 + half} ${lead}q-${half} 1.4-${half * 2} 0Z`} fill={color} />
    </>
  );
}

export function WriterIcon({ kind }: { kind: string }) {
  const shade = `url(#shade-${kind})`;
  /** 색을 칠하고 같은 모양에 그늘을 한 번 더 덮는다 */
  const solid = (d: string, fill: string) => (
    <>
      <path d={d} fill={fill} />
      <path d={d} fill={shade} />
    </>
  );
  return (
    <svg className="writer-icon" viewBox="0 0 24 52" width={24} height={52} aria-hidden>
      <defs>
        <Shade id={`shade-${kind}`} />
      </defs>
      {kind === 'plain' && (
        <>
          <circle cx={12} cy={3} r={1.3} fill="#3b3f47" />
          {solid('M11 3.5h2L16 13H8Z', '#d5d9df')}
          {solid('M7.5 13h9v10h-9Z', '#cfe3f7')}
          <path d="M7.5 16h9M7.5 19h9" stroke="#9cc0e6" strokeWidth={1} />
          {solid('M7 23h10v24q0 4-5 4t-5-4Z', '#5a9fe0')}
          <path d="M7 23h10v2H7Z" fill="#eef1f5" />
          <rect x={16} y={27} width={2.6} height={17} rx={1.3} fill="#2f6fb4" />
        </>
      )}
      {kind === 'hb' && (
        <>
          <Sharpened wood="#f1d2a8" color="#55565e" lead={7} />
          {solid('M6.5 16q1.8 2 3.67 0q1.83 2 3.66 0q1.87 2 3.67 0V41h-11Z', '#ffca45')}
          <path d="M10.17 16.5V41M13.83 16.5V41" stroke="#d99a1c" strokeWidth={0.7} />
          {solid('M6.5 41h11v5h-11Z', '#cfd3da')}
          <path d="M6.5 42.7h11M6.5 44.3h11" stroke="#8f95a0" strokeWidth={0.7} />
          {solid('M6.5 46h11v2q0 3-3 3h-5q-3 0-3-3Z', '#ff9fb0')}
        </>
      )}
      {kind === 'soft' && (
        <>
          <Sharpened wood="#e9c49a" color="#26262c" lead={10} />
          {solid('M6.5 16q1.8 2 3.67 0q1.83 2 3.66 0q1.87 2 3.67 0V49q0 2-2 2h-7q-2 0-2-2Z', '#474a55')}
          <path d="M10.17 16.5V51M13.83 16.5V51" stroke="#2b2d35" strokeWidth={0.7} />
          <path d="M6.5 40h11v2.4h-11Z" fill="#e3bd62" />
          <path d="M6.5 44h11v1h-11Z" fill="#e3bd62" />
        </>
      )}
      {kind === 'color' && (
        <>
          <Sharpened wood="#f1d2a8" color="#e8515a" lead={9} />
          {solid('M6.5 16q1.8 2 3.67 0q1.83 2 3.66 0q1.87 2 3.67 0V48q0 3-5.5 3t-5.5-3Z', '#ef6a70')}
          <path d="M10.17 16.5V50.5M13.83 16.5V50.5" stroke="#c9424c" strokeWidth={0.7} />
          <path d="M6.5 42h11v3h-11Z" fill="#fff" fillOpacity={0.85} />
        </>
      )}
      {kind === 'fountain' && (
        <>
          {solid('M12 2C13.5 6 17.5 9 17 13.5L15.5 18h-7L7 13.5C6.5 9 10.5 6 12 2Z', '#e8c25f')}
          <path d="M12 3v9.5" stroke="#7a5c17" strokeWidth={0.8} />
          <circle cx={12} cy={13.5} r={1.4} fill="#7a5c17" />
          {solid('M8.5 18h7l.8 7H7.7Z', '#2b3350')}
          {solid('M6.5 25h11v2.6h-11Z', '#e8c25f')}
          {solid('M6.5 27.600h11V46q0 5-5.5 5t-5.5-5Z', '#34406a')}
          {solid('M6.700 42h10.600v1.600H6.700Z', '#e8c25f')}
        </>
      )}
    </svg>
  );
}
