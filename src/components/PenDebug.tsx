// 주소 끝에 ?pen 을 붙이면 나타난다. S펜이 브라우저에 보내는 신호를 그대로 보여 준다.
import { useEffect, useState } from 'react';

const TYPES = ['pointerdown', 'pointerup', 'pointermove', 'pointercancel', 'contextmenu'] as const;

export function PenDebug() {
  const [lines, setLines] = useState<{ text: string; count: number }[]>([]);

  useEffect(() => {
    const log = (event: Event) => {
      const { pointerType, button, buttons, pressure } = event as PointerEvent;
      if (pointerType === 'touch') return;
      const contact = pressure > 0 ? '닿음' : '떠 있음';
      const text = `${event.type} ${pointerType ?? ''} button=${button} buttons=${buttons} ${contact}`;
      // 같은 신호가 이어지면 횟수만 센다.
      setLines((all) =>
        all[0]?.text === text ? [{ text, count: all[0].count + 1 }, ...all.slice(1)] : [{ text, count: 1 }, ...all].slice(0, 12),
      );
    };
    TYPES.forEach((type) => window.addEventListener(type, log, true));
    return () => TYPES.forEach((type) => window.removeEventListener(type, log, true));
  }, []);

  return (
    <pre className="pen-debug">
      {'S펜 신호 (최신이 위)\n'}
      {lines.map((line) => `${line.text} ×${line.count}`).join('\n')}
    </pre>
  );
}
