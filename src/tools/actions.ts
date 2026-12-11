import { Download, FileDown, FileUp, Mouse, Palette, Redo2, Undo2 } from 'lucide-react';
import type { ActionTool } from './types';

export const undo: ActionTool = {
  kind: 'action',
  id: 'undo',
  label: '되돌리기',
  icon: Undo2,
  group: 'history',
  run: (app) => app.undo(),
  disabled: (app) => !app.canUndo,
};

export const redo: ActionTool = {
  kind: 'action',
  id: 'redo',
  label: '다시 하기',
  icon: Redo2,
  group: 'history',
  run: (app) => app.redo(),
  disabled: (app) => !app.canRedo,
};

export const mouseWrite: ActionTool = {
  kind: 'action',
  id: 'mouse-write',
  label: '마우스로 쓰기',
  icon: Mouse,
  group: 'settings',
  run: (app) => app.toggleMouseWrites(),
  active: (app) => app.mouseWrites,
};

export const backupSave: ActionTool = {
  kind: 'action',
  id: 'backup-save',
  label: '백업 내보내기',
  icon: FileDown,
  group: 'file',
  run: (app) => app.exportBackup(),
};

export const backupLoad: ActionTool = {
  kind: 'action',
  id: 'backup-load',
  label: '백업 가져오기',
  icon: FileUp,
  group: 'file',
  run: (app) => app.importBackup(),
};

export const decorate: ActionTool = {
  kind: 'action',
  id: 'decorate',
  label: '꾸밈 설정',
  icon: Palette,
  group: 'settings',
  run: (app) => app.openSettings(),
};

export const installApp: ActionTool = {
  kind: 'action',
  id: 'install',
  label: '앱 설치',
  icon: Download,
  group: 'settings',
  run: (app) => app.install(),
  hidden: (app) => !app.canInstall,
};
