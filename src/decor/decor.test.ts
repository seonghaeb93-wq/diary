import { describe, expect, it } from 'vitest';
import { backupAge, parseBackup, makeBackup } from '../store/backupFormat';
import { ALL_PAGES, ART } from './catalog';
import { inside } from './geometry';

describe('스티커 목록', () => {
  const arts = ALL_PAGES.flatMap((page) => page.arts);
  it('이름표가 겹치지 않고 저장 형식에 맞는다', () => {
    expect(ART.size).toBe(arts.length);
    expect(arts.every((art) => /^[\w:.-]{1,80}$/.test(art.id))).toBe(true);
  });
  it('장마다 여덟 칸을 넘지 않는다', () => {
    expect(ALL_PAGES.every((page) => page.arts.length <= 8)).toBe(true);
  });
});

describe('다이어리 밖으로 나가지 않기', () => {
  it('스티커를 장 안으로 민다', () => {
    const item = inside({ type: 'sticker', id: 's', art: 'sun', x: -50, y: 2000, size: 100, rotation: 0 }, 1600, 1000);
    expect(item).toMatchObject({ x: 50, y: 950 });
  });
  it('테이프는 길이를 지키며 옮긴다', () => {
    const item = inside({ type: 'tape', id: 't', pattern: 'sky', x1: 1500, y1: 5, x2: 1700, y2: 5, width: 34 }, 1600, 1000);
    expect(item).toMatchObject({ x1: 1383, x2: 1583, y1: 17, y2: 17 });
  });
});

describe('백업 검사', () => {
  it('지나치게 긴 이름표가 있으면 받지 않는다', () => {
    const items = [{ type: 'sticker' as const, id: 'a'.repeat(200), art: 'sun', x: 1, y: 1, size: 10, rotation: 0 }];
    const text = JSON.stringify(makeBackup([{ id: 'month:2027-01', items, updatedAt: 0 }], [], new Date(0)));
    expect(() => parseBackup(text)).toThrow();
  });
});

describe('백업 알림', () => {
  const day = 86_400_000;
  const record = (updatedAt: number) => ({ id: 'month:2027-01', items: [{ type: 'sticker' as const, id: 's', art: 'sun', x: 1, y: 1, size: 10, rotation: 0 }], updatedAt });
  it('2주 넘게 백업하지 않은 필기가 있으면 알린다', () => {
    expect(backupAge(0, [record(day)], 20 * day)).toBe(19);
    expect(backupAge(2 * day, [record(3 * day)], 20 * day)).toBe(18);
  });
  it('쓴 것이 없거나, 백업 뒤로 쓴 것이 없거나, 얼마 안 됐으면 조용하다', () => {
    expect(backupAge(0, [], 100 * day)).toBeNull();
    expect(backupAge(5 * day, [record(3 * day)], 100 * day)).toBeNull();
    expect(backupAge(0, [record(day)], 3 * day)).toBeNull();
  });
});
