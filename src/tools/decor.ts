// 꾸미기 붙이기 도구. 도구 모음에는 없고, 테이프 걸이와 스티커 다이어리에서 고른다.
import { Bandage, Sticker } from 'lucide-react';
import { snapEnd } from '../decor/geometry';
import type { PointerTool, StickerItem, TapeItem } from './types';

const newId = () => crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
/** 영역 크기에 맞는 기본 크기. 하루 칸은 작아서 비율이 더 크다. */
const tapeWidth = (surface: number) => (surface > 1000 ? 34 : surface * 0.07);
const stickerSize = (surface: number) => (surface > 1000 ? 100 : surface * 0.2);

export const tape: PointerTool = {
  kind: 'pointer',
  id: 'tape',
  label: '마스킹 테이프',
  icon: Bandage,
  group: 'decor',
  sizes: [1],
  defaultSize: 1,
  anyPointer: true,
  start(context, [x, y]) {
    let item: TapeItem = { type: 'tape', id: newId(), pattern: context.variant ?? 'sky', x1: x, y1: y, x2: x, y2: y, width: tapeWidth(context.width) };
    return {
      move(points) {
        const [px, py] = points[points.length - 1];
        const end = snapEnd(x, y, px, py);
        item = { ...item, x2: end.x, y2: end.y };
        context.draft([...context.items, item]);
      },
      end() {
        // 톡 누르기만 하면 가운데가 그 자리인 짧은 조각을 붙인다.
        if (Math.hypot(item.x2 - x, item.y2 - y) < item.width) {
          item = { ...item, x1: x - item.width * 2, x2: x + item.width * 2, y2: y };
        }
        context.commit([...context.items, item]);
        context.draft(null);
      },
      cancel: () => context.draft(null),
    };
  },
};

export const sticker: PointerTool = {
  kind: 'pointer',
  id: 'sticker',
  label: '스티커',
  icon: Sticker,
  group: 'decor',
  sizes: [1],
  defaultSize: 1,
  anyPointer: true,
  start(context, [x, y]) {
    let item: StickerItem = { type: 'sticker', id: newId(), art: context.variant ?? 'heart', x, y, size: stickerSize(context.width), rotation: 0 };
    context.draft([...context.items, item]);
    return {
      move(points) {
        const [px, py] = points[points.length - 1];
        item = { ...item, x: px, y: py };
        context.draft([...context.items, item]);
      },
      end() {
        context.commit([...context.items, item]);
        context.draft(null);
        context.select?.(item.id);
      },
      cancel: () => context.draft(null),
    };
  },
};
