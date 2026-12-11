import { config } from '../../diary.config';
import { isDarkSheet, sheetColor } from '../ink/night';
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

const lighter = (color: string, by: number) =>
  `#${[1, 3, 5].map((at) => Math.round(parseInt(color.slice(at, at + 2), 16) * (1 - by) + 255 * by).toString(16).padStart(2, '0')).join('')}`;

/** 속지 색을 골랐으면 속지와, 그 위에서 읽히는 줄·인쇄 글씨 색으로 바꾼다. */
export function sheetTheme(theme: Theme, sheet: string): Theme {
  const paper = sheetColor(sheet);
  if (!paper) return theme;
  return isDarkSheet(sheet)
    ? { ...theme, paper, line: lighter(paper, 0.18), text: '#e6e6ea', subtext: '#a6a6b0' }
    : { ...theme, paper, line: darker(paper, 0.14), text: '#47474d', subtext: '#74747c' };
}

/** id는 테마 이름이거나, 색 휠에서 고른 '#rrggbb'. 고른 색은 흰 속지에 강조색만 바꾼다. */
export function themeFor(id: string): Theme {
  const classic = files['./classic.json'];
  if (/^#[0-9a-f]{6}$/i.test(id)) return { ...classic, accent: id, sunday: darker(id, 0.15), saturday: darker(id, 0.35) };
  return files[`./${id || config.theme}.json`] ?? classic;
}
