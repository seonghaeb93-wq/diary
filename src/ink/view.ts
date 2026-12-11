// 확대 상태 계산. x, y는 화면 가운데를 기준으로 페이지를 옮긴 거리(px)

export interface View {
  scale: number;
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export const HOME: View = { scale: 1, x: 0, y: 0 };
export const MAX_SCALE = 4;

/** 화면의 네모. 확대하기 전 페이지의 한가운데를 원점으로 한 좌표 */
export interface Frame {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * 페이지가 화면 밖으로 밀려 나가지 않게 한다.
 * frame을 주면 그 네모에 페이지가 계속 걸쳐 있는 데까지 옮길 수 있다. (점 하나로 주면 그 점이 페이지 안에 있는 데까지)
 * 없으면 stage 크기의 네모가 페이지 가운데에 놓인 것으로 본다.
 */
export function clampView(view: View, page: Size, stage: Size, frame?: Frame): View {
  const scale = Math.min(MAX_SCALE, Math.max(1, view.scale));
  if (scale === 1) return HOME;
  const box = frame ?? { left: -stage.width / 2, right: stage.width / 2, top: -stage.height / 2, bottom: stage.height / 2 };
  // 확대한 페이지가 네모보다 크면 가장자리가 네모 밖에 있도록, 작으면 제자리에
  const range = (low: number, high: number, half: number) => (half * 2 >= high - low ? { min: high - half, max: low + half } : { min: 0, max: 0 });
  const [rx, ry] = [range(box.left, box.right, (page.width * scale) / 2), range(box.top, box.bottom, (page.height * scale) / 2)];
  return {
    scale,
    x: Math.min(rx.max, Math.max(rx.min, view.x)),
    y: Math.min(ry.max, Math.max(ry.min, view.y)),
  };
}

/** from 위치(화면 가운데 기준)에 있던 지점이 to 위치로 오도록 factor배 확대 */
export function zoomAt(view: View, factor: number, from: { x: number; y: number }, to: { x: number; y: number }): View {
  const scale = Math.min(MAX_SCALE, Math.max(1, view.scale * factor));
  const ratio = scale / view.scale;
  return { scale, x: to.x - (from.x - view.x) * ratio, y: to.y - (from.y - view.y) * ratio };
}
