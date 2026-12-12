// 글상자에서 글씨가 실제로 차지하는 곳. 상자는 글보다 넓어서 올가미와 사진은 글씨를 기준으로 한다.

/** 글자들을 감싸는 화면 좌표 네모. 글자가 없으면 null */
export function writtenRect(content: Element): { left: number; top: number; right: number; bottom: number } | null {
  const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const found = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  // 줄을 담는 칸(div)은 상자만큼 넓으므로 글자 마디만 잰다.
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    range.selectNodeContents(node);
    for (const rect of range.getClientRects()) {
      if (!rect.width) continue;
      found.left = Math.min(found.left, rect.left);
      found.top = Math.min(found.top, rect.top);
      found.right = Math.max(found.right, rect.right);
      found.bottom = Math.max(found.bottom, rect.bottom);
    }
  }
  return found.left <= found.right ? found : null;
}
