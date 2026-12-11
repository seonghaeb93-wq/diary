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

/** 페이지가 화면 밖으로 밀려 나가지 않게 한다 */
export function clampView(view: View, page: Size, stage: Size): View {
  const scale = Math.min(MAX_SCALE, Math.max(1, view.scale));
  if (scale === 1) return HOME;
  const limitX = Math.max(0, (page.width * scale - stage.width) / 2);
  const limitY = Math.max(0, (page.height * scale - stage.height) / 2);
  return {
    scale,
    x: Math.min(limitX, Math.max(-limitX, view.x)),
    y: Math.min(limitY, Math.max(-limitY, view.y)),
  };
}

/** from 위치(화면 가운데 기준)에 있던 지점이 to 위치로 오도록 factor배 확대 */
export function zoomAt(view: View, factor: number, from: { x: number; y: number }, to: { x: number; y: number }): View {
  const scale = Math.min(MAX_SCALE, Math.max(1, view.scale * factor));
  const ratio = scale / view.scale;
  return { scale, x: to.x - (from.x - view.x) * ratio, y: to.y - (from.y - view.y) * ratio };
}
