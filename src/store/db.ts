// 기기 안 저장소. surfaces는 필기와 꾸미기, assets는 사용자가 넣은 이미지.
import { openDB } from 'idb';

export const database = openDB('diary', 2, {
  upgrade(db) {
    if (!db.objectStoreNames.contains('surfaces')) db.createObjectStore('surfaces', { keyPath: 'id' });
    if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets', { keyPath: 'id' });
  },
  // 다른 창이 더 새 버전을 열면 비켜 준다.
  blocking(_old, _new, event) {
    (event.target as IDBDatabase).close();
    location.reload();
  },
});
