// 기기 안 저장소. surfaces는 필기와 꾸미기, assets는 사용자가 넣은 이미지.
import { openDB } from 'idb';
import { toSixRows } from '../calendar/migrate';
import type { SurfaceRecord } from './surfaces';

export const database = openDB('diary', 3, {
  async upgrade(db, oldVersion, _newVersion, transaction) {
    if (!db.objectStoreNames.contains('surfaces')) db.createObjectStore('surfaces', { keyPath: 'id' });
    if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets', { keyPath: 'id' });
    // 3: 6주가 걸리는 달의 달력이 6줄이 됐다. 옮기기 전 원본은 'before-six-rows'에 남긴다.
    if (!db.objectStoreNames.contains('before-six-rows')) db.createObjectStore('before-six-rows', { keyPath: 'id' });
    if (oldVersion === 0) return;
    const surfaces = transaction.objectStore('surfaces');
    for (const record of (await surfaces.getAll()) as SurfaceRecord[]) {
      const items = toSixRows(record.id, record.items);
      if (items === record.items) continue;
      await transaction.objectStore('before-six-rows').put(record);
      await surfaces.put({ ...record, items });
    }
  },
  // 다른 창이 더 새 버전을 열면 비켜 준다.
  blocking(_old, _new, event) {
    (event.target as IDBDatabase).close();
    location.reload();
  },
});
