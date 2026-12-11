import { config } from '../../diary.config';
import type classic from './classic.json';

export type Theme = typeof classic;

const files = import.meta.glob<Theme>('./*.json', { eager: true, import: 'default' });

const NAMES: Record<string, string> = { classic: '하늘', pink: '분홍', sage: '풀빛', lavender: '라벤더', kraft: '크라프트' };

export const THEMES = Object.entries(files).map(([path, theme]) => {
  const id = path.slice(2, -5);
  return { id, name: NAMES[id] ?? id, theme };
});

/** 인쇄 글씨색 후보. 빈 값은 테마 색 */
export const INKS = ['', '#2b2b2b', '#6b4f3a', '#2f4a73', '#3f5f4a'];

/** 고른 테마에 인쇄 글씨색을 덮어쓴 것 */
export function themeFor(id: string, ink: string): Theme {
  const chosen = files[`./${id || config.theme}.json`] ?? files['./classic.json'];
  return ink ? { ...chosen, text: ink, subtext: `${ink}b3` } : chosen;
}
