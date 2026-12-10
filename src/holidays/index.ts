export type Holidays = Record<string, string>;

const files = import.meta.glob<Holidays>('./*/*.json', { eager: true, import: 'default' });

/** 해당 나라·연도 파일이 없으면 null */
export function holidaysFor(country: string, year: number): Holidays | null {
  return files[`./${country}/${year}.json`] ?? null;
}
