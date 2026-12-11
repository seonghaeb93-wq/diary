// 갤탭의 크롬은 S펜 버튼을 누른 채 대면 필기 신호를 주지 않고 글자를 선택한다.
// 그래서 보이지 않는 글자판을 깔아 두고, 선택의 끝이 움직이는 곳을 펜 위치로 읽는다.

export interface ClientPoint {
  clientX: number;
  clientY: number;
}

/** 글자판 내용. 화면보다 넉넉하게 만들고 넘치는 부분은 가린다. */
export function gridText(width: number, height: number): string {
  const density = window.devicePixelRatio || 1;
  const columns = Math.ceil(width / density / 4) + 1;
  const rows = Math.ceil(height / density / 9) + 1;
  return Array(rows).fill('o'.repeat(columns)).join('\n');
}

function caret(node: Node, offset: number): ClientPoint {
  const range = document.createRange();
  range.setStart(node, offset);
  const rect = range.getBoundingClientRect();
  return { clientX: rect.left, clientY: rect.top + rect.height / 2 };
}

/** 글자판 안의 선택이면 시작점과 지금 위치 */
export function selectionPoints(grid: Element): { anchor: ClientPoint; focus: ClientPoint } | null {
  const selection = getSelection();
  const { anchorNode, focusNode } = selection ?? {};
  if (!selection || !anchorNode || !focusNode || !grid.contains(anchorNode) || !grid.contains(focusNode)) return null;
  if (selection.isCollapsed) return null;
  return { anchor: caret(anchorNode, selection.anchorOffset), focus: caret(focusNode, selection.focusOffset) };
}

export interface Ends {
  anchor: ClientPoint;
  focus: ClientPoint;
}

/** 지금까지 따라온 선택 상태. pen은 마지막으로 알아낸 펜 위치 */
export interface Trail {
  ends: Ends;
  pen: ClientPoint | null;
}

/** 한 번의 신호 사이에 펜이 갈 수 있다고 보는 거리(px) */
const JUMP = 150;

const gap = (a: ClientPoint, b: ClientPoint) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

/**
 * 선택의 양 끝 중 새로 움직인 쪽이 펜이다. 뒤로 끌면 시작점과 끝점의 자리가 바뀌기도 한다.
 * erase는 이번에 지울 선분이고, joined는 직전 위치에서 이어지는지다.
 */
export function follow(trail: Trail | null, ends: Ends) {
  const keep = (pen: ClientPoint | null) => ({ trail: { ends, pen }, erase: null, joined: false });
  const moved = trail
    ? [ends.anchor, ends.focus].filter((p) => gap(p, trail.ends.anchor) > 2 && gap(p, trail.ends.focus) > 2)
    : [ends.anchor, ends.focus];
  if (!moved.length) return keep(trail!.pen);

  let pen = moved[0];
  let from = trail?.pen ?? null;
  if (moved.length === 2) {
    // 새로 시작한 선택. 양 끝이 멀면(한 줄이 통째로 잡힌 경우 등) 펜 위치를 알 수 없어 지우지 않는다.
    if (gap(ends.anchor, ends.focus) > JUMP) return keep(null);
    pen = ends.focus;
    from = ends.anchor;
  }
  // 멀리 튀었으면 사이를 선으로 잇지 않는다. 이으면 닿지 않은 것까지 지워진다.
  // 새 선택은 직전 작업과 잇지 않는다.
  const joined = moved.length === 1 && from !== null && gap(from, pen) <= JUMP;
  return { trail: { ends, pen }, erase: { from: joined || moved.length === 2 ? from! : pen, to: pen }, joined };
}
