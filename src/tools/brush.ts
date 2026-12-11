// 수채화 붓. 저장은 연필의 'water' 결로 해서, 연필 탭에서 쓴 것도 그대로 보인다.
import { Brush } from 'lucide-react';
import { strokeSession } from './stroke';
import type { PointerTool } from './types';

export const brush: PointerTool = {
  kind: 'pointer',
  id: 'brush',
  label: '수채화 붓',
  icon: Brush,
  group: 'write',
  palette: 'penColors',
  sizes: [3, 5, 8],
  defaultSize: 5,
  start: (context, point) => strokeSession('pencil', { ...context, variant: 'water' }, point),
};
