// 펜의 저장한 색. 색 선택창과 도구 모음의 팔레트가 함께 본다.
import { parseHex } from '../ink/color';

const STORAGE = 'diary.customColors';
export const SLOTS = 4;
const listeners = new Set<() => void>();

export const penColors = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  /** 저장된 글 그대로. 바뀌었는지 비교하는 데 쓴다. */
  raw: () => localStorage.getItem(STORAGE) ?? '[]',
  load(): (string | null)[] {
    try {
      const saved: unknown = JSON.parse(penColors.raw());
      if (Array.isArray(saved)) {
        return Array.from({ length: SLOTS }, (_, i) => (typeof saved[i] === 'string' ? parseHex(saved[i]) : null));
      }
    } catch (cause) {
      console.error('저장한 색을 읽지 못했습니다.', cause);
    }
    return Array(SLOTS).fill(null);
  },
  save(next: (string | null)[]) {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(next));
    } catch (cause) {
      console.error('색을 저장하지 못했습니다.', cause);
    }
    listeners.forEach((listener) => listener());
  },
};
