import { PenTool } from 'lucide-react';
import { strokeSession } from './stroke';
import type { PointerTool } from './types';

export const pen: PointerTool = {
  kind: 'pointer',
  id: 'pen',
  label: '만년필',
  icon: PenTool,
  group: 'write',
  palette: 'penColors',
  sizes: [2, 3.5, 6],
  defaultSize: 3.5,
  start: (context, point) => strokeSession('pen', context, point),
};
