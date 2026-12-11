// 그림 파일로 된 기본 스티커(티켓, 식물, 오리 로고). 사용자가 건넨 그림에서 낱개로 따서 images/에 넣었다.
import type { Art, ArtPage } from './art';

const files = import.meta.glob('./images/{ticket,plant,tree,logo}-*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const page = (title: string, prefix: string): ArtPage => ({
  title,
  arts: Object.keys(files)
    .filter((path) => path.startsWith(`./images/${prefix}-`))
    .sort()
    .map((path, i): Art => ({ id: path.slice('./images/'.length, -'.webp'.length), name: `${title} ${i + 1}`, shapes: [], image: files[path], scale: 2.2 })),
});

export const TICKETS = page('티켓', 'ticket');
export const PLANTS = page('식물', 'plant');
/** 나무·도토리와 꽃 */
export const TREES = page('식물 2', 'tree');
/** 다이어리 로고(오리). 스티커북의 '내 스티커' 장 맨 앞에 기본으로 놓인다. */
export const LOGO = page('로고', 'logo');
