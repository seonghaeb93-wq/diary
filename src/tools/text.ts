import { Type } from 'lucide-react';
import type { PointerTool } from './types';

/** 글상자: 눌러서 만들고 고친다. 입력은 글 층(TextLayer)이 처리한다. */
export const text: PointerTool = {
  kind: 'pointer',
  id: 'text',
  label: '텍스트',
  icon: Type,
  group: 'write',
  sizes: [1],
  defaultSize: 1,
  start: () => ({ move() {}, end() {}, cancel() {} }),
};
