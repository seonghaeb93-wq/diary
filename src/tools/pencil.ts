import { Pencil } from 'lucide-react';
import { strokeSession } from './stroke';
import type { PointerTool } from './types';

export const pencil: PointerTool = {
  kind: 'pointer',
  id: 'pencil',
  label: '연필',
  icon: Pencil,
  group: 'write',
  palette: 'penColors',
  sizes: [3, 5, 8],
  defaultSize: 3,
  variants: [
    { id: 'hb', label: 'HB' },
    { id: 'soft', label: '4B' },
    { id: 'color', label: '색연필' },
  ],
  start: (context, point) => strokeSession('pencil', context, point),
};
