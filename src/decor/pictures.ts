// 그림 파일로 된 기본 스티커(티켓, 글귀). 사용자가 건넨 그림에서 낱개로 따서 images/에 넣었다.
import type { Art, ArtPage } from './art';

const files = import.meta.glob('./images/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

function arts(prefix: string, name: string): Art[] {
  return Object.keys(files)
    .filter((path) => path.startsWith(`./images/${prefix}-`))
    .sort()
    .map((path, i) => ({ id: path.slice('./images/'.length, -'.webp'.length), name: `${name} ${i + 1}`, shapes: [], image: files[path], scale: 2.2 }));
}

export const TICKETS: ArtPage = { title: '티켓', arts: arts('ticket', '티켓') };

const words = arts('word', '글귀');
export const WORDS: ArtPage[] = Array.from({ length: Math.ceil(words.length / 25) }, (_, i) => ({
  title: i ? `글귀 ${i + 1}` : '글귀',
  arts: words.slice(i * 25, i * 25 + 25),
}));
