// 그림 파일로 된 기본 스티커(티켓). 사용자가 건넨 그림에서 낱개로 따서 images/에 넣었다.
import type { Art, ArtPage } from './art';

const files = import.meta.glob('./images/ticket-*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export const TICKETS: ArtPage = {
  title: '티켓',
  arts: Object.keys(files)
    .sort()
    .map((path, i): Art => ({ id: path.slice('./images/'.length, -'.webp'.length), name: `티켓 ${i + 1}`, shapes: [], image: files[path], scale: 2.2 })),
};
