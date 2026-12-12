// 교환일기의 규칙과 파일 형식. 저장소와 화면을 건드리지 않아 따로 검사할 수 있다.
import { isImageData, isItem, type Asset } from '../store/backupFormat';
import type { Item } from '../tools/types';

export const FILE_APP = 'ducklog-exchange';
const VERSION = 1;
/** 파일 하나에 담을 수 있는 장 수. 이상한 파일이 앱을 멈추지 않게 한다. */
const MAX_PAGES = 1000;

const ID = /^[a-z0-9-]{4,60}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = (value: unknown) => value === undefined || (typeof value === 'string' && DATE.test(value));

export interface Person {
  id: string;
  name: string;
}

export interface Page {
  id: string;
  /** 쓴 사람(Person.id) */
  by: string;
  /** 쓰기 시작한 때 */
  made: number;
  /** 쓴 사람이 정한 날짜(YYYY-MM-DD). 예전 장에는 없다 */
  date?: string;
  /** 상대에게 보낸 때. 있으면 잠긴 장 */
  sent: number | null;
}

export interface Notebook {
  id: string;
  me: Person;
  /** 상대가 처음 보낸 파일을 받기 전에는 모른다 */
  friend: Person | null;
  pages: Page[];
}

/** 보내고 받는 파일의 내용 */
export interface Package {
  app: typeof FILE_APP;
  version: number;
  notebook: string;
  from: Person;
  pages: (Page & { items: Item[] })[];
  assets: Asset[];
}

export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
/** 장의 필기를 저장하는 곳의 이름 */
export const surfaceOf = (page: string) => `xj:${page}`;
export const PAGE_SURFACE = /^xj:[a-z0-9-]{4,60}$/;

export const startNotebook = (name: string): Notebook => ({ id: newId('n'), me: { id: newId('u'), name: cleanName(name) || '나' }, friend: null, pages: [] });

export function cleanName(name: unknown): string {
  return typeof name === 'string' ? name.trim().slice(0, 12) : '';
}

export const isMine = (book: Notebook, page: Page) => page.by === book.me.id;

/** 내가 새 장을 쓸 차례인가: 마지막 장이 상대의 것이거나, 아직 한 장도 없을 때 */
export function myTurn(book: Notebook): boolean {
  const last = book.pages[book.pages.length - 1];
  return !last || last.by !== book.me.id;
}

/** 내가 쓴 것이고 아직 보내지 않았으면 고칠 수 있다 */
export const canEdit = (book: Notebook, page: Page) => isMine(book, page) && page.sent === null;

export const hasUnsent = (book: Notebook) => book.pages.some((page) => canEdit(book, page));

/** 새 장을 더한다. 차례가 아니면 던진다. */
export function addPage(book: Notebook, now: number, date?: string): { book: Notebook; page: Page } {
  if (!myTurn(book)) throw new Error(`${book.friend?.name ?? '친구'}의 장이 도착한 뒤에 쓸 수 있어요.`);
  const page: Page = { id: newId('p'), by: book.me.id, made: now, sent: null, ...(date && DATE.test(date) ? { date } : {}) };
  return { book: { ...book, pages: [...book.pages, page] }, page };
}

/** 아직 보내지 않은 내 장을 지운다. 보낸 장과 받은 장은 지울 수 없다 */
export function removePage(book: Notebook, id: string): Notebook {
  const page = book.pages.find((one) => one.id === id);
  if (!page || !canEdit(book, page)) throw new Error('보내기 전의 내 장만 지울 수 있어요.');
  return { ...book, pages: book.pages.filter((one) => one !== page) };
}

/** 보내는 순간: 아직 안 보낸 내 장을 모두 보낸 것으로 만든다 */
export function markSent(book: Notebook, now: number): Notebook {
  return { ...book, pages: book.pages.map((page) => (canEdit(book, page) ? { ...page, sent: now } : page)) };
}

/** 장에 붙인 그림(내 이미지·내 스티커)의 이름들. 받는 쪽에 없으니 파일에 함께 담는다. */
export function assetIdsOf(items: Item[]): string[] {
  const ids = new Set<string>();
  for (const item of items) if (item.type === 'sticker') ids.add(item.art.startsWith('frame:') ? item.art.slice(6) : item.art);
  return [...ids];
}

/** 내가 보낸 모든 장(이번에 보내는 것 포함)으로 파일 내용을 만든다. book은 이미 markSent를 거친 것이다. */
export function makePackage(book: Notebook, itemsOf: (page: string) => Item[], assetOf: (id: string) => Asset | undefined): Package {
  const pages = book.pages.filter((page) => isMine(book, page) && page.sent !== null).map((page) => ({ ...page, items: itemsOf(page.id) }));
  const wanted = new Set(pages.flatMap((page) => assetIdsOf(page.items)));
  const assets = [...wanted].map(assetOf).filter((asset): asset is Asset => !!asset);
  return { app: FILE_APP, version: VERSION, notebook: book.id, from: book.me, pages, assets };
}

const isPerson = (value: unknown): value is Person => {
  const person = value as Person;
  return !!person && ID.test(person.id) && typeof person.name === 'string' && person.name.length <= 40;
};

/** 교환일기 파일이 아니거나 망가졌으면 사용자에게 보여 줄 말을 담아 던진다. */
export function parsePackage(text: string): Package {
  let data: Package;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('교환일기 파일이 아닙니다.');
  }
  if (data?.app !== FILE_APP || !Array.isArray(data.pages)) throw new Error('교환일기 파일이 아닙니다.');
  if (data.version !== VERSION) throw new Error('이 앱보다 새로운 버전의 파일입니다. 앱을 새로 열어 주세요.');
  const sound =
    ID.test(data.notebook) &&
    isPerson(data.from) &&
    data.pages.length <= MAX_PAGES &&
    data.pages.every((page) => ID.test(page?.id) && ID.test(page.by) && Number.isFinite(page.made) && isDate(page.date) && (page.sent === null || Number.isFinite(page.sent)) && Array.isArray(page.items) && page.items.every(isItem));
  if (!sound) throw new Error('파일의 일부가 망가져 있어 가져오지 않았습니다.');
  const assets = (Array.isArray(data.assets) ? data.assets : []).filter((a) => /^[\w:.-]{1,80}$/.test(a?.id) && ['sticker', 'cover', 'tape'].includes(a.kind) && isImageData(a.data));
  return { ...data, assets, from: { id: data.from.id, name: cleanName(data.from.name) || '친구' } };
}

export interface Received {
  book: Notebook;
  /** 새로 생기거나 바뀐 장의 필기 */
  incoming: { page: string; items: Item[] }[];
  added: number;
}

/**
 * 받은 파일을 노트에 합친다. 노트가 없으면 파일의 노트로 새로 시작한다.
 * 보낸 사람이 쓴 장만 받고, 내가 쓴 장은 어떤 경우에도 바뀌지 않는다.
 */
export function receive(book: Notebook | null, pkg: Package, myName: string): Received {
  if (book && pkg.from.id === book.me.id) throw new Error('내가 보낸 파일이에요. 친구가 보낸 파일을 골라 주세요.');
  if (book && book.id !== pkg.notebook) throw new Error('지금 쓰는 교환일기와 다른 노트의 파일이에요.');
  if (book?.friend && book.friend.id !== pkg.from.id) throw new Error('다른 친구가 보낸 파일이에요.');
  const base: Notebook = book ?? { id: pkg.notebook, me: { id: newId('u'), name: cleanName(myName) || '나' }, friend: pkg.from, pages: [] };
  const pages = [...base.pages];
  const incoming: Received['incoming'] = [];
  let added = 0;
  for (const page of pkg.pages) {
    // 보낸 사람이 쓰고 이미 보낸 장만 받는다.
    if (page.by !== pkg.from.id || page.sent === null) continue;
    const at = pages.findIndex((have) => have.id === page.id);
    if (at >= 0 && pages[at].by !== pkg.from.id) continue;
    const { items, ...record } = page;
    if (at >= 0) pages[at] = record;
    else {
      pages.push(record);
      added++;
    }
    incoming.push({ page: page.id, items });
  }
  pages.sort((a, b) => a.made - b.made);
  return { book: { ...base, friend: pkg.from, pages }, incoming, added };
}

/** 저장해 둔 노트를 읽을 때 쓰는 검사. 망가졌으면 null */
export function cleanNotebook(value: unknown): Notebook | null {
  const book = value as Notebook;
  if (!book || !ID.test(book.id) || !isPerson(book.me) || !(book.friend === null || isPerson(book.friend)) || !Array.isArray(book.pages)) return null;
  const pages = book.pages.filter((page) => ID.test(page?.id) && ID.test(page.by) && Number.isFinite(page.made) && isDate(page.date) && (page.sent === null || Number.isFinite(page.sent)));
  return { id: book.id, me: book.me, friend: book.friend, pages };
}
