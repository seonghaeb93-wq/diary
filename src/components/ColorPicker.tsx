import { Palette as PaletteIcon, Pipette, Plus } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { alphaOf, faded, hexToHsv, hsvToHex, parseHex, tinted, type Hsv } from '../ink/color';
import { colorAt } from '../ink/eyedropper';
import { penColors } from '../store/penColors';

const SIZE = 180;

/** 저장한 색 칸을 어디에 둘지. 주지 않으면 펜 색 칸 */
export interface Slots {
  load(): (string | null)[];
  save(next: (string | null)[]): void;
}

function Wheel({ hsv, onChange }: { hsv: Hsv; onChange(next: Hsv): void }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvas.current!.getContext('2d')!;
    const center = canvas.current!.width / 2;
    const hues = context.createConicGradient(0, center, center);
    for (let i = 0; i <= 6; i++) hues.addColorStop(i / 6, `hsl(${i * 60} 100% 50%)`);
    const white = context.createRadialGradient(center, center, 0, center, center, center);
    white.addColorStop(0, '#fff');
    white.addColorStop(1, '#fff0');
    for (const fill of [hues, white]) {
      context.fillStyle = fill;
      context.beginPath();
      context.arc(center, center, center, 0, Math.PI * 2);
      context.fill();
    }
  }, []);

  function pick(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - bounds.left - bounds.width / 2;
    const y = event.clientY - bounds.top - bounds.height / 2;
    const h = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
    const s = Math.min(1, Math.hypot(x, y) / (bounds.width / 2));
    // 검정에서 색을 고르면 보이지 않으므로 밝기를 올려 준다.
    onChange({ h, s, v: hsv.v < 0.15 ? 1 : hsv.v });
  }

  const angle = (hsv.h * Math.PI) / 180;
  return (
    <div
      className="wheel"
      style={{ width: SIZE, height: SIZE }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        pick(event);
      }}
      onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && pick(event)}
    >
      <canvas ref={canvas} width={SIZE * 2} height={SIZE * 2} />
      <span
        className="knob"
        style={{
          left: SIZE / 2 + Math.cos(angle) * hsv.s * (SIZE / 2),
          top: SIZE / 2 + Math.sin(angle) * hsv.s * (SIZE / 2),
          background: hsvToHex(hsv),
        }}
      />
    </div>
  );
}

function Panel({ color, onColor, onPick, kept, ink }: { color: string; onColor(color: string): void; onPick(): void; kept: Slots; ink: boolean }) {
  const [hsv, setHsv] = useState(() => hexToHsv(color));
  const [strength, setStrength] = useState(() => alphaOf(color));
  const mix = ink ? faded : tinted;
  const [code, setCode] = useState(color);
  const [slots, setSlots] = useState(kept.load);
  const hold = useRef<{ timer: number; done: boolean }>({ timer: 0, done: false });

  // 색이 밖에서 바뀌면 맞춘다. 휠에서 바꾼 경우에는 색상각을 잃지 않게 그대로 둔다.
  useEffect(() => {
    if (mix(hsvToHex(hsv), strength) !== color) {
      setHsv(hexToHsv(color));
      setStrength(alphaOf(color));
    }
    setCode((current) => (parseHex(current) === color ? current : color));
  }, [color]);
  useEffect(() => () => clearTimeout(hold.current.timer), []);

  const choose = (next: Hsv, level = strength) => {
    setHsv(next);
    setStrength(level);
    onColor(mix(hsvToHex(next), level));
  };

  const save = (index: number) => {
    const next = slots.map((slot, i) => (i === index ? color : slot));
    setSlots(next);
    kept.save(next);
  };

  return (
    <>
      <Wheel hsv={hsv} onChange={(next) => choose(next)} />
      <input
        type="range"
        aria-label="밝기"
        min={0}
        max={100}
        value={Math.round(hsv.v * 100)}
        onChange={(event) => choose({ ...hsv, v: Number(event.target.value) / 100 })}
        style={{ background: `linear-gradient(to right, #000, ${hsvToHex({ ...hsv, v: 1 })})` }}
      />
      <label className="strength">
        진하기 {Math.round(strength * 100)}%
        <input
          type="range"
          aria-label="진하기"
          min={10}
          max={100}
          value={Math.round(strength * 100)}
          onChange={(event) => choose(hsv, Number(event.target.value) / 100)}
          style={{ background: `linear-gradient(to right, ${mix(hsvToHex(hsv), 0.1)}, ${hsvToHex(hsv)})` }}
        />
      </label>

      <div className="slots">
        {slots.map((slot, i) => (
          <button
            key={i}
            aria-label={slot ? `내 색 ${slot}` : '지금 색 저장'}
            aria-pressed={slot === color}
            style={slot ? { background: slot } : undefined}
            onPointerDown={() => {
              hold.current.done = false;
              if (!slot) return;
              // 길게 누르면 지금 색으로 바꿔 넣는다.
              hold.current.timer = window.setTimeout(() => {
                hold.current.done = true;
                save(i);
              }, 550);
            }}
            onPointerUp={() => clearTimeout(hold.current.timer)}
            onPointerLeave={() => clearTimeout(hold.current.timer)}
            onClick={() => {
              if (hold.current.done) return;
              if (slot) onColor(slot);
              else save(i);
            }}
          >
            {!slot && <Plus size={16} aria-hidden />}
          </button>
        ))}
        <button className="dropper" title="화면에서 색 가져오기" aria-label="화면에서 색 가져오기" onClick={onPick}>
          <Pipette size={18} aria-hidden />
        </button>
      </div>
      <p className="hint">+ 로 저장 · 길게 누르면 바꾸기</p>

      <label className="code">
        색 코드
        <input
          value={code}
          maxLength={9}
          spellCheck={false}
          autoCapitalize="off"
          onChange={(event) => {
            setCode(event.target.value);
            // 입력 중에는 6자리가 다 됐을 때만 바꾼다.
            const next = event.target.value.replace('#', '').length === 6 && parseHex(event.target.value);
            if (next) onColor(next);
          }}
          onBlur={() => setCode(parseHex(code) ?? color)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            const next = parseHex(code);
            if (next) onColor(next);
            event.currentTarget.blur();
          }}
        />
      </label>
    </>
  );
}

/** 색 목록 맨 오른쪽의 버튼과, 누르면 열리는 색 선택창 */
export function ColorPicker({ color, custom, onColor, kept = penColors, palette = false, ink = false }: { color: string; custom: boolean; onColor(color: string): void; kept?: Slots; palette?: boolean; ink?: boolean }) {
  const [state, setState] = useState<'closed' | 'open' | 'picking'>('closed');
  const [at, setAt] = useState({ top: 0, left: 0 });
  const trigger = useRef<HTMLButtonElement>(null);

  function open() {
    const bounds = trigger.current!.getBoundingClientRect();
    setAt({ top: bounds.bottom + 8, left: Math.max(8, Math.min(bounds.left - 90, window.innerWidth - 260)) });
    setState('open');
  }

  return (
    <>
      <button ref={trigger} title="색 고르기" aria-label="색 고르기" aria-pressed={custom} onClick={open}>
        {palette ? (
          // 휠에서 고른 색을 쓰는 중이면 아이콘이 그 색이 된다.
          <PaletteIcon size={20} color={custom ? color : undefined} aria-hidden />
        ) : (
          <span className="rainbow">{custom && <span style={{ background: color }} />}</span>
        )}
      </button>

      {state === 'open' && (
        <>
          <div className="backdrop" onClick={() => setState('closed')} />
          <div className="picker" role="dialog" aria-label="색 고르기" style={{ ...at, maxHeight: `calc(100dvh - ${at.top + 8}px)` }}>
            <Panel color={color} onColor={onColor} onPick={() => setState('picking')} kept={kept} ink={ink} />
          </div>
        </>
      )}

      {state === 'picking' && (
        <div
          className="picking"
          onClick={(event) => {
            const picked = colorAt(event.clientX, event.clientY);
            if (picked) onColor(picked);
            setState('open');
          }}
        >
          <p>색을 가져올 곳을 누르세요</p>
        </div>
      )}
    </>
  );
}
