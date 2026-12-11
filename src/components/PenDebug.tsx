// 주소 끝에 ?pen 을 붙이면 나타난다. S펜이 브라우저에 보내는 신호를 그대로 보여 준다.
import { useEffect, useState } from 'react';

const TYPES = [
  'pointerdown',
  'pointerup',
  'pointermove',
  'pointercancel',
  'contextmenu',
  'touchstart',
  'touchend',
  'mousedown',
  'selectstart',
  'selectionchange',
  'diary:shape',
] as const;

export function PenDebug() {
  const [lines, setLines] = useState<{ text: string; count: number }[]>([]);

  useEffect(() => {
    const log = (event: Event) => {
      let text: string = event.type;
      if (event instanceof PointerEvent) {
        const contact = event.pressure > 0 ? `닿음 힘 ${event.pressure.toFixed(1)}` : '떠 있음';
        text += ` ${event.pointerType} button=${event.button} buttons=${event.buttons} ${contact}`;
      }
      if (event instanceof CustomEvent) text += ` ${event.detail}`;
      if (event.type === 'selectionchange') text += ` 글자 ${getSelection()?.toString().length ?? 0}`;
      // 같은 신호가 이어지면 횟수만 센다.
      setLines((all) =>
        all[0]?.text === text ? [{ text, count: all[0].count + 1 }, ...all.slice(1)] : [{ text, count: 1 }, ...all].slice(0, 14),
      );
    };
    TYPES.forEach((type) => document.addEventListener(type, log, true));
    return () => TYPES.forEach((type) => document.removeEventListener(type, log, true));
  }, []);

  return (
    <>
      {/* 버튼을 누른 채 그으면 글자 선택으로 바뀌는 기기인지 확인하는 칸 */}
      <div className="pen-test">{'버튼을 누른 채 이 칸을 그어보세요 가나다라마바사 아자차카타파하 '.repeat(6)}</div>
      <pre className="pen-debug">
        {'S펜 신호 (최신이 위)\n'}
        {lines.map((line) => `${line.text} ×${line.count}`).join('\n')}
      </pre>
    </>
  );
}
