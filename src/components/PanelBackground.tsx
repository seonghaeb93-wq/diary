import { PANEL } from '../calendar/grid';
import type { Theme } from '../themes';

export function PanelBackground({ title, theme }: { title: string; theme: Theme }) {
  return (
    <g>
      <text x={0} y={18} fontSize={15} fill={theme.text}>
        {title}
      </text>
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1={0} x2={PANEL.width} y1={60 + i * 39} y2={60 + i * 39} stroke={theme.line} />
      ))}
    </g>
  );
}
