import { Maximize2, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { config } from '../diary.config';
import { PAGE, PANEL, calendarCells, cellAt, miniCells, monthKey } from './calendar/grid';
import { InkSurface, type Brush } from './components/InkSurface';
import { MonthBackground } from './components/MonthBackground';
import { MonthPicker } from './components/MonthPicker';
import { PanelBackground } from './components/PanelBackground';
import { PenDebug } from './components/PenDebug';
import { Toolbar } from './components/Toolbar';
import { useZoom } from './components/useZoom';
import { holidaysFor } from './holidays';
import { install } from './store/install';
import { store } from './store/surfaces';
import { theme } from './themes';
import { eraser, pen, pointerTools } from './tools';
import type { Grain } from './ink/grain';
import type { AppActions, PointerTool } from './tools/types';

const holidays = holidaysFor(config.country, config.year);
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function monthFromHash(): number {
  const match = location.hash.match(/^#(\d{4})-(\d{2})$/);
  const month = match ? Number(match[2]) : 0;
  if (month >= 1 && month <= 12) return month;
  const today = new Date();
  return today.getFullYear() === config.year ? today.getMonth() + 1 : 1;
}

const toolDefaults = Object.fromEntries(
  pointerTools.map((tool) => [tool.id, { color: tool.palette ? theme[tool.palette][0] : '', size: tool.defaultSize, grain: tool.variants?.[0].id }]),
);

export function App() {
  const [month, setMonth] = useState(monthFromHash);
  const [selected, setSelected] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [tool, setTool] = useState<PointerTool>(pen);
  const [settings, setSettings] = useState(toolDefaults);
  const [mouseWrites, setMouseWrites] = useState(false);
  useSyncExternalStore(store.subscribe, store.version);
  const canInstall = useSyncExternalStore(install.subscribe, install.available);

  /** 두 손가락 톡으로 지우개에서 돌아갈 도구 */
  const beforeEraser = useRef<PointerTool>(pen);
  const zoom = useZoom({
    canNext: month < 12,
    canPrevious: month > 1,
    onSwipe: (step) => {
      location.hash = monthKey(config.year, month + step);
    },
    onTwoFingerTap: () => {
      if (tool !== eraser) beforeEraser.current = tool;
      setTool(tool === eraser ? beforeEraser.current : eraser);
    },
  });
  const { reset } = zoom;
  useEffect(() => reset(), [month, reset]);

  useEffect(() => {
    const onHashChange = () => {
      setMonth(monthFromHash());
      setSelected(null);
      setExpanded(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const key = monthKey(config.year, month);
  const monthId = `month:${key}`;
  const panelId = selected ? `day:${selected}` : `check:${key}`;
  // 크게 보기 중에는 뒤에 가려진 달력의 필기를 되돌리지 않는다.
  const visible = expanded ? [panelId] : [monthId, panelId];

  const brush: Brush = {
    tool,
    ...settings[tool.id],
    eraserSize: settings[eraser.id].size,
    mouseWrites,
  };

  const actions: AppActions = {
    undo: () => store.undo(visible),
    redo: () => store.redo(visible),
    canUndo: store.canUndo(visible),
    canRedo: store.canRedo(visible),
    mouseWrites,
    toggleMouseWrites: () => setMouseWrites((on) => !on),
    canInstall,
    install: install.run,
  };

  const calendar = calendarCells(config.year, month);
  const cells = [...calendar, ...miniCells(config.year, month)];
  const select = (date: string) => setSelected((current) => (current === date ? null : date));

  let panelTitle = 'MONTHLY CHECK POINT';
  if (selected) {
    const [, m, d] = selected.split('-').map(Number);
    const weekday = WEEKDAYS[new Date(config.year, m - 1, d).getDay()];
    panelTitle = `${m}월 ${d}일 (${weekday}) ${holidays?.[selected] ?? ''}`;
  }

  const set = (change: Partial<{ color: string; size: number; grain: Grain }>) =>
    setSettings((all) => ({ ...all, [tool.id]: { ...all[tool.id], ...change } }));

  const toolbar = (
    <Toolbar
      app={actions}
      current={tool}
      color={brush.color}
      size={brush.size}
      palette={tool.palette ? theme[tool.palette] : []}
      variant={brush.grain}
      onVariant={(grain) => set({ grain })}
      onTool={setTool}
      onColor={(color) => set({ color })}
      onSize={(size) => set({ size })}
    />
  );

  const percent = (value: number, total: number) => `${(value / total) * 100}%`;
  const panelStyle: CSSProperties = {
    left: percent(PANEL.x, PAGE.width),
    top: percent(PANEL.y, PAGE.height),
    width: percent(PANEL.width, PAGE.width),
    height: percent(PANEL.height, PAGE.height),
  };

  const panel = (className: string, style?: CSSProperties) => (
    <InkSurface key={panelId} id={panelId} width={PANEL.width} height={PANEL.height} brush={brush} zoom={className === 'panel' ? zoom.settled : 1} className={className} style={style}>
      <PanelBackground title={panelTitle} theme={theme} />
    </InkSurface>
  );

  return (
    <main style={{ background: theme.desk, '--paper': theme.paper, '--accent': theme.accent } as CSSProperties}>
      <header>
        {toolbar}
        <MonthPicker year={config.year} month={month} />
      </header>

      {store.error() && <p role="alert">{store.error()}</p>}
      {!holidays && <p role="alert">{config.year}년 {config.country} 공휴일 파일이 없어 공휴일을 표시하지 않습니다.</p>}

      <div className="stage" ref={zoom.stage}>
        <div
          className="page"
          ref={zoom.page}
          style={
            zoom.view.scale > 1
              ? { transform: `translate(${zoom.view.x}px, ${zoom.view.y}px) scale(${zoom.view.scale})` }
              : zoom.pull
                ? { transform: `translateX(${zoom.pull}px)`, transition: 'none' }
                : undefined
          }
        >
          <InkSurface
            key={monthId}
            id={monthId}
            width={PAGE.width}
            height={PAGE.height}
            brush={brush}
            zoom={zoom.settled}
            onTap={(x, y) => {
              const cell = cellAt(cells, x, y);
              if (cell) select(cell.date);
            }}
            isTapZone={(x, y) => {
              const cell = cellAt(cells, x, y);
              return !!cell && y - cell.rect.y < 28 && x - cell.rect.x < 46;
            }}
          >
            <MonthBackground year={config.year} month={month} selected={selected} holidays={holidays ?? {}} theme={theme} />
          </InkSurface>

          {!expanded && panel('panel', panelStyle)}
          <div className="panel-buttons" style={{ top: panelStyle.top, right: percent(PAGE.width - PANEL.x - PANEL.width, PAGE.width) }}>
            <button title="크게 보기" aria-label="크게 보기" onClick={() => setExpanded(true)}>
              <Maximize2 size={15} aria-hidden />
            </button>
            {selected && (
              <button title="닫기" aria-label="닫기" onClick={() => setSelected(null)}>
                <X size={16} aria-hidden />
              </button>
            )}
          </div>
        </div>
        {zoom.view.scale > 1 && (
          <button className="zoom-reset" onClick={reset}>
            <RotateCcw size={15} aria-hidden />
            {Math.round(zoom.view.scale * 100)}% · 원래 크기
          </button>
        )}
      </div>

      {expanded && (
        <div className="overlay">
          <div className="sheet">
            {toolbar}
            <button className="close" onClick={() => setExpanded(false)}>
              작게 보기
            </button>
            {panel('large')}
          </div>
        </div>
      )}
      {new URLSearchParams(location.search).has('pen') && <PenDebug />}
    </main>
  );
}
