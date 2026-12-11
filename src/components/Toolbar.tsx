import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { tools } from '../tools';
import { levelOf, sizeAt } from '../tools/sizes';
import type { AppActions, PointerTool } from '../tools/types';
import { ColorPicker } from './ColorPicker';
import { Palette } from './Palette';

const FOLDED = 'diary.toolbarFolded';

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
  /** 굵기 밀대의 손잡이 그림. 빈 값이면 동그라미 */
  knob: string;
}

export function Toolbar({ app, current, color, size, palette, variant, onVariant, onTool, onColor, onSize, knob }: Props) {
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

  /** 접으면 지금 도구 단추 하나만 남는다 */
  const [folded, setFolded] = useState(() => localStorage.getItem(FOLDED) === 'yes');
  const fold = (next: boolean) => {
    setFolded(next);
    setMenu(null);
    try {
      localStorage.setItem(FOLDED, next ? 'yes' : 'no');
    } catch (cause) {
      console.warn('도구 모음 상태를 저장하지 못했습니다.', cause);
    }
  };

  const variants = current.variants?.map((option) => (
    <button key={option.id} className="chip" aria-pressed={option.id === variant} onClick={() => onVariant(option.id)}>
      {option.label}
    </button>
  ));
  const level = levelOf(size, current.sizes);
  // 점의 크기는 눈금을 따라 자란다.
  const dot = 3 + level * 0.17;
  const sizes = (
    <label className="size-slider">
      <span className="size-dot">
        <span className="dot" style={{ width: dot, height: dot }} />
      </span>
      <input
        type="range"
        aria-label="굵기"
        className={knob ? 'with-picture' : undefined}
        style={{ '--level': `${level}%`, ...(knob && { '--knob': `url("${knob}")` }) } as CSSProperties}
        min={0}
        max={100}
        value={level}
        onChange={(event) => onSize(sizeAt(Number(event.target.value), current.sizes))}
      />
      <output>{level}</output>
    </label>
  );

  if (folded)
    return (
      <div className="toolbar">
        <button title="도구 펼치기" aria-label="도구 펼치기" className="unfold" onClick={() => fold(false)}>
          <current.icon size={20} aria-hidden />
          <ChevronRight size={16} aria-hidden />
        </button>
      </div>
    );

  return (
    <>
      <div className="toolbar">
        <button title="도구 접기" aria-label="도구 접기" onClick={() => fold(true)}>
          <ChevronLeft size={18} aria-hidden />
        </button>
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
        {palette.length > 0 && <Palette palette={palette} color={color} onColor={onColor} />}
        {palette.length > 0 && <ColorPicker palette ink color={color} custom={!palette.includes(color)} onColor={onColor} />}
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
