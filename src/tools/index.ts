// 새 도구: 파일을 하나 만들고 아래 목록에 더하면 도구 모음에 나타난다.
import { backupLoad, backupSave, decorate, installApp, mouseWrite, redo, undo } from './actions';
import { eraser } from './eraser';
import { highlighter } from './highlighter';
import { pen } from './pen';
import { pencil } from './pencil';
import type { PointerTool, Tool } from './types';

export const tools: Tool[] = [pen, pencil, highlighter, eraser, undo, redo, decorate, backupSave, backupLoad, mouseWrite, installApp];

export const pointerTools = tools.filter((tool): tool is PointerTool => tool.kind === 'pointer');
export { sticker, tape } from './decor';
export { eraser, pencil };
