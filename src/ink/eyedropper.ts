// 갤탭의 크롬에는 기본 스포이트 기능이 없어 화면의 필기와 인쇄 색을 직접 읽는다.
import { toHex } from './color';

/** 누른 곳 주변에서 가장 진한 필기 색. 연필 질감의 빈틈을 눌러도 잡히도록 조금 넓게 본다. */
function inkColor(canvas: HTMLCanvasElement, clientX: number, clientY: number): string | null {
  const bounds = canvas.getBoundingClientRect();
  const scale = canvas.width / bounds.width;
  const reach = Math.max(1, Math.round(6 * scale));
  const x = Math.round((clientX - bounds.left) * scale) - reach;
  const y = Math.round((clientY - bounds.top) * scale) - reach;
  const { data } = canvas.getContext('2d')!.getImageData(x, y, reach * 2 + 1, reach * 2 + 1);

  let best = 0;
  for (let i = 4; i < data.length; i += 4) if (data[i + 3] > data[best + 3]) best = i;
  return data[best + 3] > 20 ? toHex(data[best], data[best + 1], data[best + 2]) : null;
}

/** 필기가 없으면 인쇄된 글자·선의 색. 아무것도 없으면 null */
export function colorAt(clientX: number, clientY: number): string | null {
  const stack = document.elementsFromPoint(clientX, clientY).filter((element) => !element.closest('.picking'));
  const surface = stack.map((element) => element.closest('.surface')).find(Boolean);
  const ink = surface && inkColor(surface.querySelector('canvas')!, clientX, clientY);
  if (ink) return ink;

  // 위에 있는 것부터: 인쇄된 도형의 칠, 그다음 바탕색
  for (const element of stack) {
    const style = getComputedStyle(element);
    const paint = element instanceof SVGElement ? (Number(style.fillOpacity) === 1 ? style.fill : '') : style.backgroundColor;
    const rgb = paint.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
    if (rgb) return toHex(Number(rgb[1]), Number(rgb[2]), Number(rgb[3]));
  }
  return null;
}

interface Screen {
  freeze?(): boolean;
  pixel?(x: number, y: number): string;
}

/** 색을 읽는 함수를 만든다. 앱에서는 지금 화면을 찍어 두고 보이는 색을 그대로 읽는다(사진·표지·스티커 포함). */
export function sampler(): (clientX: number, clientY: number) => string | null {
  const screen = (window as unknown as { DuckFiles?: Screen }).DuckFiles;
  if (!screen?.freeze?.()) return colorAt;
  return (x, y) => screen.pixel!(x * window.devicePixelRatio, y * window.devicePixelRatio) || null;
}
