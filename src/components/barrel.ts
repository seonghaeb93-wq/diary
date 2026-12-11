// 갤탭의 크롬은 S펜 버튼을 누른 채 대면 필기 신호를 주지 않고 글자를 선택한다.
// 버튼을 누른 채 펜이 떠 있으면 보이지 않는 글자판을 깔고, 선택의 끝이 움직이는 곳을 펜 위치로 읽는다.

export interface ClientPoint {
  clientX: number;
  clientY: number;
}

/** 글자판 내용. 화면보다 넉넉하게 만들고 넘치는 부분은 가린다. */
export const GRID_TEXT = Array(220).fill('o'.repeat(500)).join('\n');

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
