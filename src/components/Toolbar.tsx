import { Fragment } from 'react';
import type { Grain } from '../ink/grain';
import { tools } from '../tools';
import { ColorPicker } from './ColorPicker';
import type { AppActions, PointerTool } from '../tools/types';

interface Props {
  app: AppActions;
  current: PointerTool;
  color: string;
  size: number;
  palette: string[];
  variant?: string;
  onVariant(variant: Grain): void;
  onTool(tool: PointerTool): void;
  onColor(color: string): void;
  onSize(size: number): void;
}

export function Toolbar({ app, current, color, size, palette, variant, onVariant, onTool, onColor, onSize }: Props) {
  const shown = tools.filter((tool) => !(tool.kind === 'action' && tool.hidden?.(app)));

  return (
    <div className="toolbar">
      {shown.map((tool, i) => (
        <Fragment key={tool.id}>
          {i > 0 && shown[i - 1].group !== tool.group && <span className="divider" />}
          <button
            title={tool.label}
            aria-label={tool.label}
            aria-pressed={tool.kind === 'pointer' ? tool === current : tool.active?.(app)}
            disabled={tool.kind === 'action' && tool.disabled?.(app)}
            onClick={() => (tool.kind === 'pointer' ? onTool(tool) : tool.run(app))}
          >
            <tool.icon size={20} aria-hidden />
          </button>
        </Fragment>
      ))}
      {current.variants && <span className="divider" />}
      {current.variants?.map((option) => (
        <button
          key={option.id}
          className="chip"
          aria-pressed={option.id === variant}
          onClick={() => onVariant(option.id)}
        >
          {option.label}
        </button>
      ))}
      <span className="divider" />
      {current.sizes.map((option, i) => (
        <button key={option} aria-label={`굵기 ${i + 1}`} aria-pressed={option === size} onClick={() => onSize(option)}>
          <span className="dot" style={{ width: 6 + i * 5, height: 6 + i * 5 }} />
        </button>
      ))}
      {palette.length > 0 && <span className="divider" />}
      {palette.map((option) => (
        <button key={option} aria-label={`색 ${option}`} aria-pressed={option === color} onClick={() => onColor(option)}>
          <span className="dot" style={{ width: 18, height: 18, background: option }} />
        </button>
      ))}
      {palette.length > 0 && <ColorPicker color={color} custom={!palette.includes(color)} onColor={onColor} />}
    </div>
  );
}
