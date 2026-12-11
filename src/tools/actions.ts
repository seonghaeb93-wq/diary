import { Download, Settings, Redo2, Undo2 } from 'lucide-react';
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

export const decorate: ActionTool = {
  kind: 'action',
  id: 'decorate',
  label: '꾸밈 설정',
  icon: Settings,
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
