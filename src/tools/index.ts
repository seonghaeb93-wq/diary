// 새 도구: 파일을 하나 만들고 아래 목록에 더하면 도구 모음에 나타난다.
import { decorate, installApp, redo, undo } from './actions';
import { brush } from './brush';
import { eraser } from './eraser';
import { highlighter } from './highlighter';
import { lasso } from './lasso';
import { pen } from './pen';
import { pencil } from './pencil';
import type { PointerTool, Tool } from './types';

export const tools: Tool[] = [pen, pencil, brush, highlighter, eraser, lasso, undo, redo, decorate, installApp];

export const pointerTools = tools.filter((tool): tool is PointerTool => tool.kind === 'pointer');
export { sticker, tape } from './decor';
export { eraser, pencil };
