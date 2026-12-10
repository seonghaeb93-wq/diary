import { config } from '../../diary.config';
import type classic from './classic.json';

export type Theme = typeof classic;

const themes = import.meta.glob<Theme>('./*.json', { eager: true, import: 'default' });

export const theme: Theme = themes[`./${config.theme}.json`] ?? themes['./classic.json'];
