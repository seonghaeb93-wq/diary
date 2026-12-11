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
  const stack = document.elementsFromPoint(clientX, clientY);
  const surface = stack.map((element) => element.closest('.surface')).find(Boolean);
  if (!surface) return null;

  const ink = inkColor(surface.querySelector('canvas')!, clientX, clientY);
  if (ink) return ink;

  for (const element of stack) {
    if (!(element instanceof SVGElement) || !surface.contains(element)) continue;
    const { fill, fillOpacity } = getComputedStyle(element);
    const rgb = fill.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
    if (rgb && Number(fillOpacity) === 1) return toHex(Number(rgb[1]), Number(rgb[2]), Number(rgb[3]));
  }
  return null;
}
