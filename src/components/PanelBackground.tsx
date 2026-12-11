import { PANEL } from '../calendar/grid';
import type { Prefs } from '../store/backupFormat';
import type { Theme } from '../themes';

/** 줄 간격. 속지 모양이 달라도 같은 자리를 써서 글씨가 어긋나지 않는다. */
const GAP = 39;
const TOP = 60;

export function PanelBackground({ title, theme, paper }: { title: string; theme: Theme; paper: Prefs['paper'] }) {
  const rows = Array.from({ length: 9 }, (_, i) => TOP + i * GAP);
  const columns = Array.from({ length: 10 }, (_, i) => i * (PANEL.width / 9));

  return (
    <g>
      <text x={0} y={18} fontSize={15} fill={theme.text}>
        {title}
      </text>
      {(paper === 'lined' || paper === 'grid') && rows.map((y) => <line key={y} x1={0} x2={PANEL.width} y1={y} y2={y} stroke={theme.line} />)}
      {paper === 'grid' && columns.map((x) => <line key={x} x1={x} x2={x} y1={TOP - GAP} y2={TOP + 8 * GAP} stroke={theme.line} />)}
      {paper === 'dot' && rows.map((y) => columns.map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} fill={theme.subtext} />))}
    </g>
  );
}
