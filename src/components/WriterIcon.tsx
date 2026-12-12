// 필기도구 고르기 창의 그림. 모양만 봐도 구분되게 심과 몸통을 다르게 그렸다.
export function WriterIcon({ kind }: { kind: string }) {
  return (
    <svg className="writer-icon" viewBox="0 0 24 46" width={24} height={46} aria-hidden>
      {kind === 'plain' && (
        <>
          <rect x={8} y={3} width={8} height={29} rx={3} fill="#4b8fd4" />
          <rect x={15} y={5} width={2.5} height={15} rx={1.2} fill="#2f6aa8" />
          <path d="M8 32h8l-3 9h-2Z" fill="#c9ccd1" />
          <path d="M11 41h2l-1 3Z" fill="#333" />
        </>
      )}
      {(kind === 'hb' || kind === 'soft' || kind === 'color') && (
        <>
          <rect x={6.5} y={3} width={11} height={29} fill={kind === 'hb' ? '#f2c14e' : kind === 'soft' ? '#3f4147' : '#e4605e'} />
          <path d="M10.2 3h3.6v29h-3.6Z" fill="#fff" fillOpacity={0.22} />
          <path d="M6.5 32h11L12 44Z" fill="#e8c9a0" />
          {/* 4B는 심이 굵게 많이 드러난다 */}
          <path d={kind === 'soft' ? 'M9 37.500h6L12 44Z' : 'M10.400 40.500h3.200L12 44Z'} fill={kind === 'color' ? '#e4605e' : '#3a3a40'} />
        </>
      )}
      {kind === 'fountain' && (
        <>
          <rect x={7} y={3} width={10} height={20} rx={4} fill="#2e3a59" />
          <rect x={7} y={19} width={10} height={3} fill="#d4af5a" />
          <rect x={8.500} y={22} width={7} height={7} fill="#1f2941" />
          <path d="M8.500 29h7L17 34L12 44L7 34Z" fill="#d4af5a" />
          <path d="M12 35.500V44" stroke="#6d561f" strokeWidth={1} />
          <circle cx={12} cy={35} r={1.400} fill="#6d561f" />
        </>
      )}
    </svg>
  );
}
