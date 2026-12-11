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
import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { FONTS, SIZES } from '../text/html';

const COLORS = ['#2b2b2b', '#d63a3a', '#e8791a', '#2e8b57', '#2060c0', '#8a4fbf', '#d6568c', '#8c8c8c'];
const BACKS = ['transparent', '#fff2a8', '#ffd6e0', '#d3f0d0', '#cfe8ff', '#e8dcff'];
const ALIGNS = [
  ['justifyLeft', AlignLeft, '왼쪽 맞춤'],
  ['justifyCenter', AlignCenter, '가운데 맞춤'],
  ['justifyRight', AlignRight, '오른쪽 맞춤'],
] as const;

/** 지금 선택한 글에 서식을 준다 */
function apply(command: string, value?: string) {
  // 배경색은 span style로만 만들 수 있다. 나머지는 태그로 남긴다.
  document.execCommand('styleWithCSS', false, String(command === 'hiliteColor'));
  document.execCommand(command, false, value);
}

const listOf = () => {
  const node = getSelection()?.anchorNode;
  return (node instanceof Element ? node : node?.parentElement)?.closest('.text-content ul, .text-content ol') ?? null;
};

function check() {
  const list = listOf();
  if (list?.tagName === 'UL' && list.classList.contains('check')) return apply('insertUnorderedList');
  if (list?.tagName !== 'UL') apply('insertUnorderedList');
  const made = listOf();
  made?.classList.add('check');
  // 서식 명령이 아니라서 바뀐 것을 직접 알린다.
  made?.closest('.text-content')?.dispatchEvent(new Event('input', { bubbles: true }));
}

export function TextBar({ onNewBox }: { onNewBox(): void }) {
  const [menu, setMenu] = useState<'color' | 'back' | 'font' | 'size' | 'align' | null>(null);
  const run = (command: string, value?: string) => {
    apply(command, value);
    setMenu(null);
  };
  const button = (name: string, mark: ReactNode, act: () => void) => (
    <button key={name} title={name} aria-label={name} onClick={act}>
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
