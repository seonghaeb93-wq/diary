import { config } from '../../diary.config';
import type classic from './classic.json';

export type Theme = typeof classic;

const files = import.meta.glob<Theme>('./*.json', { eager: true, import: 'default' });

const NAMES: Record<string, string> = { classic: '하늘', pink: '분홍', sage: '풀빛', lavender: '라벤더', kraft: '크라프트' };

export const THEMES = Object.entries(files).map(([path, theme]) => {
  const id = path.slice(2, -5);
  return { id, name: NAMES[id] ?? id, theme };
});

/** '#rrggbb'를 어둡게 */
const darker = (color: string, by: number) =>
  `#${[1, 3, 5].map((at) => Math.round(parseInt(color.slice(at, at + 2), 16) * (1 - by)).toString(16).padStart(2, '0')).join('')}`;

/** '다크' 질감: 속지만 어둡게 하고 줄과 인쇄 글씨를 밝게 */
export const nightly = (theme: Theme): Theme => ({ ...theme, paper: '#2b2b31', line: '#4b4b55', text: '#e6e6ea', subtext: '#9d9da8' });

/** id는 테마 이름이거나, 색 휠에서 고른 '#rrggbb'. 고른 색은 흰 속지에 강조색만 바꾼다. */
export function themeFor(id: string): Theme {
  const classic = files['./classic.json'];
  if (/^#[0-9a-f]{6}$/i.test(id)) return { ...classic, accent: id, sunday: darker(id, 0.15), saturday: darker(id, 0.35) };
  return files[`./${id || config.theme}.json`] ?? classic;
}
