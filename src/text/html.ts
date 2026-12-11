// 글상자의 서식. 저장·표시·그림 저장이 같은 규칙을 쓴다.

/** 글꼴 크기 단계(execCommand의 1~7)와 화면에 보이는 숫자 */
export const SIZES: [step: number, label: number][] = [
  [1, 11],
  [2, 13],
  [3, 15],
  [4, 18],
  [5, 22],
  [6, 28],
  [7, 36],
];
/** 가장 작은 단계(11)보다 작은 크기. size="1"에 data-size를 덧붙여 적는다. */
export const SMALL = [7, 9];

/** 줄 간격(글자 크기의 배수)과 화면에 보이는 숫자. 1.45가 기본 */
export const LINES: [value: number, label: string][] = [
  [1, '1.0'],
  [1.2, '1.2'],
  [1.45, '1.5'],
  [1.8, '1.8'],
  [2.2, '2.2'],
  [2.8, '2.8'],
];

export const FONTS: [face: string, name: string][] = [
  ['sans-serif', '고딕'],
  ['serif', '명조'],
  ['monospace', '타자'],
];

export const px = (label: number) => Math.round(label * 1.6);

/** 앱과 그림 저장이 함께 쓰는 글 모양 */
export const TEXT_CSS = `
.text-content { font: ${px(15)}px/1.45 system-ui, 'Noto Sans KR', sans-serif; color: #2b2b2b; white-space: pre-wrap; word-break: break-word; overflow-wrap: anywhere; }
.text-content :is(ul, ol) { margin: 0; padding-left: 1.5em; }
.text-content blockquote { margin: 0 0 0 1.6em; border: 0; padding: 0; }
.text-content ul.check { list-style: none; }
.text-content ul.check > li { position: relative; }
.text-content ul.check > li::before { content: ''; position: absolute; left: -1.3em; top: 0.34em; width: 0.7em; height: 0.7em; border: 0.09em solid #666; border-radius: 0.18em; }
.text-content ul.check > li.done::before { background: #6b6b6b; box-shadow: inset 0 0 0 0.14em #fff; }
.text-content ul.check > li.done { color: #999; text-decoration: line-through; }
${SIZES.map(([step, label]) => `.text-content font[size="${step}"] { font-size: ${px(label)}px; }`).join('\n')}
${SMALL.map((label) => `.text-content font[data-size="${label}"] { font-size: ${px(label)}px; }`).join('\n')}
`;

/** 어두운 속지: 색을 안 정했거나 기본 검정인 글은 흰색으로 */
export const NIGHT_TEXT = `.text-content, .text-content font[color="#2b2b2b"] { color: #f4f4f4; }`;

const TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'FONT', 'SPAN', 'DIV', 'P', 'BR', 'OL', 'UL', 'LI', 'BLOCKQUOTE']);
const DROPPED = new Set(['SCRIPT', 'STYLE', 'TEMPLATE', 'IFRAME', 'OBJECT', 'SVG', 'MATH']);
const COLOR = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|transparent)$/i;
const SIDES = ['left', 'center', 'right'];

/** 정한 태그와 속성만 남긴다. 모르는 태그는 벗기고 글자는 지킨다. */
export function sanitize(html: string): string {
  const source = new DOMParser().parseFromString(html, 'text/html').body;
  const target = document.implementation.createHTMLDocument('');
  const copy = (from: Node, to: Node) => {
    for (const node of from.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        to.appendChild(target.createTextNode(node.textContent ?? ''));
        continue;
      }
      if (!(node instanceof Element)) continue;
      const tag = node.tagName.toUpperCase();
      if (DROPPED.has(tag)) continue;
      if (!TAGS.has(tag)) {
        copy(node, to);
        continue;
      }
      const element = target.createElement(tag);
      const style = (node as HTMLElement).style;
      const align = node.getAttribute('align') ?? style.textAlign;
      if (SIDES.includes(align)) element.style.textAlign = align;
      if (COLOR.test(style.backgroundColor)) element.style.backgroundColor = style.backgroundColor;
      if (COLOR.test(style.color)) element.style.color = style.color;
      if (tag === 'FONT') {
        const [color, face, size] = ['color', 'face', 'size'].map((name) => node.getAttribute(name));
        if (color && COLOR.test(color)) element.setAttribute('color', color);
        if (face && FONTS.some(([known]) => known === face)) element.setAttribute('face', face);
        if (size && /^[1-7]$/.test(size)) element.setAttribute('size', size);
        const small = node.getAttribute('data-size');
        if (small && SMALL.includes(Number(small))) element.setAttribute('data-size', small);
      }
      if (tag === 'UL' && node.classList.contains('check')) element.className = 'check';
      if (tag === 'LI' && node.classList.contains('done')) element.className = 'done';
      copy(node, element);
      to.appendChild(element);
    }
  };
  copy(source, target.body);
  return target.body.innerHTML;
}

/** 글자도 목록도 없으면 빈 상자 */
export function isBlank(html: string): boolean {
  const body = new DOMParser().parseFromString(html, 'text/html').body;
  return !body.textContent?.replace(/\u200B/g, '').trim() && !body.querySelector('li');
}
