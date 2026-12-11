// 글을 고칠 때 뜨는 서식 줄. 누름이 글의 선택을 풀지 않게 한다.
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Baseline,
  Bold,
  Highlighter,
  IndentDecrease,
  IndentIncrease,
  Italic,
  List,
  ListOrdered,
  SquareCheck,
  SquarePlus,
  Strikethrough,
  Underline,
} from 'lucide-react';
import { useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { FONTS, SIZES } from '../text/html';

const COLORS = ['#2b2b2b', '#d63a3a', '#e8791a', '#2e8b57', '#2060c0', '#8a4fbf', '#d6568c', '#8c8c8c'];
const BACKS = ['transparent', '#fff2a8', '#ffd6e0', '#d3f0d0', '#cfe8ff', '#e8dcff'];
const ALIGNS = [
  ['justifyLeft', AlignLeft, '왼쪽 맞춤'],
  ['justifyCenter', AlignCenter, '가운데 맞춤'],
  ['justifyRight', AlignRight, '오른쪽 맞춤'],
] as const;

/** 글자에 주는 서식. 고른 글이 없으면 지금 줄 전체에 준다. */
const INLINE = new Set(['bold', 'italic', 'underline', 'strikeThrough', 'foreColor', 'hiliteColor', 'fontName', 'fontSize']);

const contentOf = (node: Node | null) => (node instanceof Element ? node : node?.parentElement)?.closest<HTMLElement>('.text-content') ?? null;

function exec(command: string, value?: string) {
  // 배경색은 span style로만 만들 수 있다. 나머지는 태그로 남긴다.
  document.execCommand('styleWithCSS', false, String(command === 'hiliteColor'));
  document.execCommand(command, false, value);
}

/** 한글 자판이 조합 중인 글자를 확정한다. 조합 중에는 서식이 사라진다. */
function settle(selection: Selection) {
  const range = selection.getRangeAt(0).cloneRange();
  selection.removeAllRanges();
  selection.addRange(range);
}

/**
 * 선택한 글에 서식을 준다. 한글 자판은 '다음에 칠 글자'의 서식을 잊어버리므로,
 * 고른 글이 없으면 지금 줄 전체에 주고 커서를 줄 끝에 둔다(이어 쓰면 같은 서식).
 */
function apply(command: string, value?: string) {
  const selection = getSelection();
  if (!selection?.rangeCount || !contentOf(selection.anchorNode)) return;
  settle(selection);
  if (!INLINE.has(command) || !selection.isCollapsed) {
    const atEnd = selection.isCollapsed && /List$/.test(command);
    exec(command, value);
    // 목록을 만들면서 커서가 줄 앞으로 가는 자판이 있어 줄 끝에 둔다.
    if (atEnd) selection.modify('move', 'forward', 'paragraphboundary');
    return;
  }
  selection.modify('move', 'backward', 'paragraphboundary');
  selection.modify('extend', 'forward', 'paragraphboundary');
  if (!selection.toString().replace(/\n/g, '')) {
    // 빈 줄: 보이지 않는 글자 하나에 서식을 입혀 두면 그 안에 이어 써진다.
    selection.collapseToStart();
    document.execCommand('insertText', false, '\u200B');
    selection.modify('extend', 'backward', 'character');
  }
  exec(command, value);
  selection.collapseToEnd();
}

const listOf = (content: HTMLElement) => {
  const selection = getSelection()!;
  const node = selection.anchorNode;
  const near = (node instanceof Element ? node : node?.parentElement)?.closest('ul, ol');
  if (near && content.contains(near)) return near;
  return [...content.querySelectorAll('ul, ol')].find((list) => selection.containsNode(list, true)) ?? null;
};

function check() {
  const content = contentOf(getSelection()?.anchorNode ?? null);
  if (!content) return;
  const list = listOf(content);
  if (list?.tagName === 'UL' && list.classList.contains('check')) return apply('insertUnorderedList');
  if (list?.tagName !== 'UL') apply('insertUnorderedList');
  listOf(content)?.classList.add('check');
  // 서식 명령이 아니라서 바뀐 것을 직접 알린다.
  content.dispatchEvent(new Event('input', { bubbles: true }));
}

export function TextBar({ onNewBox }: { onNewBox(): void }) {
  const [menu, setMenu] = useState<'color' | 'back' | 'font' | 'size' | 'align' | null>(null);
  const run = (command: string, value?: string) => {
    apply(command, value);
    setMenu(null);
  };
  /** 누른 자리. 줄을 옆으로 민 것은 누른 것이 아니다. */
  const from = useRef<{ x: number; y: number } | null>(null);
  // 기기에 따라 누른 뒤의 click이 오지 않으므로, 손을 뗄 때 실행한다.
  const button = (name: string, mark: ReactNode, act: () => void) => (
    <button
      key={name}
      title={name}
      aria-label={name}
      onPointerDown={(event) => (from.current = { x: event.clientX, y: event.clientY })}
      onPointerUp={(event) => {
        const start = from.current;
        from.current = null;
        if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 10) act();
      }}
      // 자판(키보드)으로 누른 것
      onClick={(event) => event.detail === 0 && act()}
    >
      {mark}
    </button>
  );
  const icon = (Icon: typeof Bold) => <Icon size={18} aria-hidden />;
  const toggle = (next: NonNullable<typeof menu>) => () => setMenu(menu === next ? null : next);

  return createPortal(
    <div
      className="text-bar"
      // 글의 선택을 지키고, 여기의 누름이 장에 전해지지 않게 한다.
      onPointerDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onMouseDown={(event) => event.preventDefault()}
      onPointerUp={(event) => event.stopPropagation()}
    >
      <div className="text-row">
        {button('체크박스', icon(SquareCheck), check)}
        {button('글자색', icon(Baseline), toggle('color'))}
        {button('글자 배경색', icon(Highlighter), toggle('back'))}
        {button('글꼴', <span>Aa</span>, toggle('font'))}
        {button('글자 크기', <span>15</span>, toggle('size'))}
        {button('굵게', icon(Bold), () => run('bold'))}
        {button('기울임', icon(Italic), () => run('italic'))}
        {button('밑줄', icon(Underline), () => run('underline'))}
        {button('취소선', icon(Strikethrough), () => run('strikeThrough'))}
        {button('번호 목록', icon(ListOrdered), () => run('insertOrderedList'))}
        {button('점 목록', icon(List), () => run('insertUnorderedList'))}
        {button('맞춤', icon(AlignLeft), toggle('align'))}
        {button('들여쓰기', icon(IndentIncrease), () => run('indent'))}
        {button('내어쓰기', icon(IndentDecrease), () => run('outdent'))}
        {button('새 글상자', icon(SquarePlus), onNewBox)}
      </div>
      {menu && (
        <div className="text-row">
          {menu === 'color' && COLORS.map((color) => button(`글자색 ${color}`, <span className="chip-dot" style={{ background: color }} />, () => run('foreColor', color)))}
          {menu === 'back' &&
            BACKS.map((color) => button(`배경색 ${color}`, <span className={color === 'transparent' ? 'chip-dot none' : 'chip-dot'} style={{ background: color }} />, () => run('hiliteColor', color)))}
          {menu === 'font' && FONTS.map(([face, name]) => button(name, <span style={{ fontFamily: face }}>{name}</span>, () => run('fontName', face)))}
          {menu === 'size' && SIZES.map(([step, label]) => button(`크기 ${label}`, <span>{label}</span>, () => run('fontSize', String(step))))}
          {menu === 'align' && ALIGNS.map(([command, Icon, name]) => button(name, <Icon size={18} aria-hidden />, () => run(command)))}
        </div>
      )}
    </div>,
    document.body,
  );
}
