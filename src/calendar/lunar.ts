// 음력. 브라우저에 든 단기력(dangi)으로 계산해서 따로 데이터가 필요 없다.
let format: Intl.DateTimeFormat | null = null;

/** 날짜(YYYY-MM-DD)의 음력 월·일 */
export function lunarOf(date: string): { month: number; day: number; leap: boolean } | null {
  format ??= new Intl.DateTimeFormat('en-u-ca-dangi', { month: 'numeric', day: 'numeric', timeZone: 'UTC' });
  // 단기력을 모르는 브라우저는 양력을 돌려주므로 쓰지 않는다.
  if (format.resolvedOptions().calendar !== 'dangi') return null;
  const parts = format.formatToParts(new Date(`${date}T00:00:00Z`));
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const month = parseInt(value('month'), 10);
  const day = parseInt(value('day'), 10);
  return month && day ? { month, day, leap: !/^\d+$/.test(value('month')) } : null;
}

/** 종이 다이어리처럼 음력 초하루와 보름에만 적는다 */
export function lunarLabel(date: string): string {
  const lunar = lunarOf(date);
  if (!lunar || (lunar.day !== 1 && lunar.day !== 15)) return '';
  return `음 ${lunar.leap ? '윤' : ''}${lunar.month}.${lunar.day}`;
}
