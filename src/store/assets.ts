// 사용자가 넣은 이미지(내 스티커, 표지 사진). 크기를 줄여 data URL로 저장한다.
import { database } from './db';
import { isImageData, type Asset } from './backupFormat';

const MAX_SIDE = 640;
/** 올가미로 만든 스티커가 모이는 장의 이름 */
export const MADE = '내 스티커';
const cache = new Map<string, Asset>();
const listeners = new Set<() => void>();
let version = 0;

function emit() {
  version++;
  listeners.forEach((listener) => listener());
}

/** 내 테이프 그림의 가로/세로 비율. 무늬 칸을 그림 모양에 맞춘다. */
const ratios = new Map<string, number>();

function measure(asset: Asset) {
  if (asset.kind !== 'tape' || typeof Image === 'undefined') return;
  const image = new Image();
  image.onload = () => {
    ratios.set(asset.id, image.width / image.height || 1);
    emit();
  };
  image.src = asset.data;
}

const loaded = database
  .then((db) => db.getAll('assets') as Promise<Asset[]>)
  .then((all) => {
    all.forEach((asset) => {
      cache.set(asset.id, asset);
      measure(asset);
    });
    emit();
  })
  .catch((cause) => console.error('내 이미지를 불러오지 못했습니다.', cause));

async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('이 이미지는 읽을 수 없어요. JPG나 PNG로 바꿔서 넣어 주세요.');
  });
  const ratio = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // 투명한 부분을 지키면서 작게 저장한다.
  return canvas.toDataURL('image/webp', 0.9);
}

export const assets = {
  /** 저장해 둔 이미지를 다 읽었을 때(못 읽어도 끝난다) */
  ready: loaded,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  version: () => version,
  get: (id: string) => cache.get(id),
  ratio: (id: string) => ratios.get(id) ?? 1,
  list: (kind: Asset['kind']) => [...cache.values()].filter((asset) => asset.kind === kind && !asset.hidden),
  all: () => [...cache.values()],

  async add(file: File, kind: Asset['kind']): Promise<string> {
    if (!file.type.startsWith('image/') || file.type.includes('svg')) throw new Error('사진이나 그림 파일만 넣을 수 있어요.');
    const data = await shrink(file);
    if (!isImageData(data)) throw new Error('이 이미지는 읽을 수 없어요.');
    const asset: Asset = { id: `${kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, kind, data };
    await (await database).put('assets', asset);
    cache.set(asset.id, asset);
    measure(asset);
    emit();
    return asset.id;
  },

  /** 이미 그림(data URL)인 것을 '내 스티커' 장에 넣는다. 올가미로 만든 스티커 */
  async addPicture(data: string): Promise<string> {
    if (!isImageData(data)) throw new Error('스티커로 만들지 못했어요.');
    const asset: Asset = { id: `sticker-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, kind: 'sticker', data, page: MADE };
    await (await database).put('assets', asset);
    cache.set(asset.id, asset);
    emit();
    return asset.id;
  },

  /** 장에 붙이려고 만든 그림. 스티커 목록에는 나오지 않는다(숨김). 붙여 둔 곳에서는 보인다. */
  async addHidden(data: string): Promise<string> {
    if (!isImageData(data)) throw new Error('그림을 만들지 못했어요.');
    const asset: Asset = { id: `sticker-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, kind: 'sticker', data, hidden: true };
    await (await database).put('assets', asset);
    cache.set(asset.id, asset);
    measure(asset);
    emit();
    return asset.id;
  },

  /** 누끼 딴 스티커들을 이름 붙인 장에 넣는다. */
  async addPieces(pieces: string[], page: string) {
    if (!pieces.every(isImageData)) throw new Error('이 이미지는 읽을 수 없어요.');
    const db = await database;
    const stamp = Date.now().toString(36);
    // 한 거래로 넣어, 중간에 실패하면 아무것도 남지 않게 한다. 번호는 넣은 순서를 지킨다.
    const added = pieces.map((data, i): Asset => ({ id: `sticker-${stamp}-${String(i).padStart(3, '0')}`, kind: 'sticker', data, page }));
    const transaction = db.transaction('assets', 'readwrite');
    await Promise.all([...added.map((asset) => transaction.store.put(asset)), transaction.done]);
    added.forEach((asset) => cache.set(asset.id, asset));
    emit();
  },

  /** 내가 만든 장 이름. 처음 만든 순서 */
  pages(): string[] {
    const sorted = [...cache.values()].filter((asset) => asset.kind === 'sticker' && asset.page).sort((a, b) => a.id.localeCompare(b.id));
    const shown = new Set(sorted.filter((asset) => !asset.hidden).map((asset) => asset.page));
    return [...new Set(sorted.map((asset) => asset.page!))].filter((page) => shown.has(page));
  },

  /** 내가 만든 장의 이름을 바꾼다. 지운(숨긴) 것까지 함께 옮긴다. */
  async renamePage(from: string, to: string) {
    const moved = [...cache.values()].filter((asset) => asset.page === from).map((asset) => ({ ...asset, page: to }));
    const transaction = (await database).transaction('assets', 'readwrite');
    await Promise.all([...moved.map((asset) => transaction.store.put(asset)), transaction.done]);
    moved.forEach((asset) => cache.set(asset.id, asset));
    emit();
  },

  /** 목록에서만 뺀다. 데이터는 남겨 붙여 둔 곳이 비지 않게 한다. */
  async hide(id: string) {
    const asset = cache.get(id);
    if (!asset) return;
    const next = { ...asset, hidden: true };
    await (await database).put('assets', next);
    cache.set(id, next);
    emit();
  },

  /** 백업에서 가져온 것 중 없는 것만 더한다. */
  async restore(incoming: Asset[]) {
    const db = await database;
    for (const asset of incoming) {
      if (cache.has(asset.id)) continue;
      await db.put('assets', asset);
      cache.set(asset.id, asset);
      measure(asset);
    }
    emit();
  },
};
