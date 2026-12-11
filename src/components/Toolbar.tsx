import { Fragment, useEffect, useRef, useState } from 'react';
import { tools } from '../tools';
import type { AppActions, PointerTool } from '../tools/types';
import { ColorPicker } from './ColorPicker';

interface Props {
  app: AppActions;
  current: PointerTool;
  color: string;
  size: number;
  palette: string[];
  variant?: string;
  onVariant(variant: string): void;
  onTool(tool: PointerTool): void;
  onColor(color: string): void;
  onSize(size: number): void;
}

export function Toolbar({ app, current, color, size, palette, variant, onVariant, onTool, onColor, onSize }: Props) {
  const shown = tools.filter((tool) => !(tool.kind === 'action' && tool.hidden?.(app)));
  /** 도구 아래 작은 창의 위치. null이면 닫힘 */
  const [menu, setMenu] = useState<{ top: number; left: number } | null>(null);
  const popup = useRef<HTMLDivElement>(null);

  // 바깥을 누르면 닫는다. 그 누름은 그대로 전달되어 바로 지울 수 있다.
  useEffect(() => {
    if (!menu) return;
    const close = (event: PointerEvent) => {
      const target = event.target as Element;
      if (!popup.current?.contains(target) && !target.closest('[data-popover-trigger]')) setMenu(null);
    };
    window.addEventListener('pointerdown', close, true);
    return () => window.removeEventListener('pointerdown', close, true);
  }, [menu]);

  function press(tool: PointerTool, button: HTMLElement) {
    onTool(tool);
    if (!tool.popover) return setMenu(null);
    const bounds = button.getBoundingClientRect();
    setMenu(menu && current === tool ? null : { top: bounds.bottom + 8, left: Math.max(8, bounds.left - 60) });
  }

  const variants = current.variants?.map((option) => (
    <button key={option.id} className="chip" aria-pressed={option.id === variant} onClick={() => onVariant(option.id)}>
      {option.label}
    </button>
  ));
  const sizes = current.sizes.map((option, i) => (
    <button key={option} aria-label={`굵기 ${i + 1}`} aria-pressed={option === size} onClick={() => onSize(option)}>
      <span className="dot" style={{ width: 6 + i * 5, height: 6 + i * 5 }} />
    </button>
  ));

  return (
    <>
      <div className="toolbar">
        {shown.map((tool, i) => (
          <Fragment key={tool.id}>
            {i > 0 && shown[i - 1].group !== tool.group && <span className="divider" />}
            <button
              title={tool.label}
              aria-label={tool.label}
              aria-pressed={tool.kind === 'pointer' ? tool === current : tool.active?.(app)}
              data-popover-trigger={tool.kind === 'pointer' && tool.popover ? true : undefined}
              disabled={tool.kind === 'action' && tool.disabled?.(app)}
              onClick={(event) => (tool.kind === 'pointer' ? press(tool, event.currentTarget) : tool.run(app))}
            >
              <tool.icon size={20} aria-hidden />
            </button>
          </Fragment>
        ))}
        {variants && !current.popover && (
          <>
            <span className="divider" />
            {variants}
          </>
        )}
        {current.popover !== 'all' && current.sizes.length > 1 && (
          <>
            <span className="divider" />
            {sizes}
          </>
        )}
        {palette.length > 0 && <span className="divider" />}
        {palette.map((option) => (
          <button key={option} aria-label={`색 ${option}`} aria-pressed={option === color} onClick={() => onColor(option)}>
            <span className="dot" style={{ width: 18, height: 18, background: option }} />
          </button>
        ))}
        {palette.length > 0 && <ColorPicker color={color} custom={!palette.includes(color)} onColor={onColor} />}
      </div>

      {menu && current.popover && (
        <div ref={popup} className="tool-popover" role="dialog" aria-label={current.label} style={menu}>
          <div>
            {current.popover === 'variants' && <span className="popover-name">필압</span>}
            {variants}
          </div>
          {current.popover === 'all' && <div>{sizes}</div>}
        </div>
      )}
    </>
  );
}
