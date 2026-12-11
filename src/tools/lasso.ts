import { Lasso } from 'lucide-react';
import type { PointerTool } from './types';

/** 올가미: 필기를 둘러 골라서 옮기거나 지운다. 고르는 처리는 필기장(InkSurface)이 한다. */
export const lasso: PointerTool = {
  kind: 'pointer',
  id: 'lasso',
  label: '올가미',
  icon: Lasso,
  group: 'write',
  sizes: [1],
  defaultSize: 1,
  start: () => ({ move() {}, end() {}, cancel() {} }),
};
