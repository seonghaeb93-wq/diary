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
  sizes: [3, 5, 8],
  defaultSize: 5,
  variants: [
    { id: 'soft', label: '약' },
    { id: 'medium', label: '중' },
    { id: 'brush', label: '강' },
  ],
  popover: 'variants',
  start: (context, point) => strokeSession('pen', context, point),
};
