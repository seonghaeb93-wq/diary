import { describe, expect, it } from 'vitest';
import type { Item } from '../tools/types';
import { addPage, assetIdsOf, canEdit, makePackage, markSent, myTurn, parsePackage, receive, removePage, startNotebook, type Notebook } from './model';

const dot = (id: string): Item => ({ type: 'stroke', id, tool: 'pen', color: '#000', size: 4, points: [[1, 1, 0.5]] }) as Item;
const picture = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/** 서로 다른 두 기기: 가영이 먼저 시작해 한 장 쓰고 보낸다 */
function started() {
  const gayoung = startNotebook('가영');
  const { book, page } = addPage(gayoung, 1000);
  return { book, page };
}

describe('차례와 잠금', () => {
  it('처음 시작한 사람은 쓸 수 있고, 한 장을 쓰면 상대 장이 올 때까지 새 장을 쓸 수 없다', () => {
    const { book } = started();
    expect(myTurn(startNotebook('가영'))).toBe(true);
    expect(myTurn(book)).toBe(false);
    expect(() => addPage(book, 2000)).toThrow(/도착한 뒤/);
  });

  it('보내기 전에는 고칠 수 있고 보낸 뒤에는 고칠 수 없다', () => {
    const { book, page } = started();
    expect(canEdit(book, page)).toBe(true);
    const sent = markSent(book, 3000);
    expect(canEdit(sent, sent.pages[0])).toBe(false);
    expect(sent.pages[0].sent).toBe(3000);
    // 이미 보낸 장의 보낸 시각은 바뀌지 않는다.
    expect(markSent(sent, 9999).pages[0].sent).toBe(3000);
  });
});

describe('날짜와 지우기', () => {
  it('정한 날짜가 장에 남고, 파일로 보내도 따라간다', () => {
    const { book } = addPage(startNotebook('가영'), 1000, '2027-03-05');
    expect(book.pages[0].date).toBe('2027-03-05');
    const pkg = makePackage(markSent(book, 2000), () => [], () => undefined);
    expect(receive(null, parsePackage(JSON.stringify(pkg)), '나').book.pages[0].date).toBe('2027-03-05');
    expect(() => parsePackage(JSON.stringify({ ...pkg, pages: [{ ...pkg.pages[0], date: 'x' }] }))).toThrow(/망가져/);
  });

  it('보내기 전의 내 장은 지우고 다시 쓸 수 있고, 보낸 장은 지울 수 없다', () => {
    const { book, page } = started();
    const emptied = removePage(book, page.id);
    expect(emptied.pages).toEqual([]);
    expect(myTurn(emptied)).toBe(true);
    expect(() => removePage(markSent(book, 2000), page.id)).toThrow(/보내기 전/);
  });
});

describe('보내고 받기', () => {
  const items = [dot('a'), { type: 'sticker', id: 's', art: `frame:sticker-x1`, x: 5, y: 5, size: 100, rotation: 0 } as Item];

  function sendFirst() {
    const { book } = started();
    const sent = markSent(book, 3000);
    const text = JSON.stringify(makePackage(sent, () => items, (id) => (id === 'sticker-x1' ? { id, kind: 'sticker', data: picture } : undefined)));
    return { sent, text };
  }

  it('받으면 친구의 장이 붙고 내 차례가 된다. 보낸 그림도 함께 온다', () => {
    const { text } = sendFirst();
    const got = receive(null, parsePackage(text), '나나');
    expect(got.added).toBe(1);
    expect(got.book.me.name).toBe('나나');
    expect(got.book.friend?.name).toBe('가영');
    expect(myTurn(got.book)).toBe(true);
    expect(canEdit(got.book, got.book.pages[0])).toBe(false);
    expect(got.incoming[0].items).toEqual(items);
    expect(parsePackage(text).assets.map((a) => a.id)).toEqual(['sticker-x1']);
  });

  it('답장을 쓰고 보내면 서로의 장이 번갈아 쌓이고, 같은 파일을 또 받아도 늘지 않는다', () => {
    const { sent, text } = sendFirst();
    const second = receive(null, parsePackage(text), '나나').book;
    const written = addPage(second, 4000).book;
    const reply = makePackage(markSent(written, 5000), () => [dot('b')], () => undefined);
    const back = receive(sent, parsePackage(JSON.stringify(reply)), '가영');
    expect(back.added).toBe(1);
    expect(back.book.pages.map((p) => p.by === back.book.me.id)).toEqual([true, false]);
    expect(myTurn(back.book)).toBe(true);
    expect(receive(back.book, parsePackage(JSON.stringify(reply)), '가영').added).toBe(0);
  });

  it('내 장은 어떤 파일로도 바뀌지 않는다', () => {
    const { sent, text } = sendFirst();
    const forged = parsePackage(text);
    forged.from = { id: 'u-friend-1', name: '친구' };
    // 친구가 "가영의 장"을 자기 것처럼 다시 보낸 경우: 쓴 사람이 보낸 사람이 아니므로 받지 않는다.
    const got = receive(sent, forged, '가영');
    expect(got.added).toBe(0);
    expect(got.incoming).toEqual([]);
    expect(got.book.pages[0]).toEqual(sent.pages[0]);
  });

  it('내가 보낸 파일이나 다른 노트·다른 친구의 파일은 거절한다', () => {
    const { sent, text } = sendFirst();
    expect(() => receive(sent, parsePackage(text), '가영')).toThrow(/내가 보낸/);
    const other = startNotebook('나나');
    expect(() => receive(other, parsePackage(text), '나나')).toThrow(/다른 노트/);
    const mine: Notebook = receive(null, parsePackage(text), '나나').book;
    const stranger = parsePackage(text);
    stranger.from = { id: 'u-stranger', name: '낯선 이' };
    expect(() => receive(mine, stranger, '나나')).toThrow(/다른 친구/);
  });

  it('아직 보내지 않은 장은 받지 않는다', () => {
    const { book } = started();
    const draft = makePackage({ ...book, pages: book.pages.map((p) => ({ ...p, sent: 1 })) }, () => [], () => undefined);
    draft.pages[0].sent = null;
    expect(receive(null, parsePackage(JSON.stringify(draft)), '나나').added).toBe(0);
  });
});

describe('파일 검사', () => {
  it('교환일기가 아니거나 망가진 파일은 이유를 알려 준다', () => {
    expect(() => parsePackage('{')).toThrow(/교환일기 파일이 아닙니다/);
    expect(() => parsePackage('{"app":"other"}')).toThrow(/교환일기 파일이 아닙니다/);
    const { book } = started();
    const pkg = makePackage(markSent(book, 1), () => [], () => undefined);
    const broken = { ...pkg, pages: [{ ...pkg.pages[0], items: [{ type: 'stroke', id: 'x' }] }] };
    expect(() => parsePackage(JSON.stringify(broken))).toThrow(/망가져/);
    expect(() => parsePackage(JSON.stringify({ ...pkg, version: 99 }))).toThrow(/새로운 버전/);
  });

  it('그림 데이터가 아닌 것은 받지 않는다', () => {
    const { book } = started();
    const pkg = makePackage(markSent(book, 1), () => [], () => undefined);
    const text = JSON.stringify({ ...pkg, assets: [{ id: 'sticker-a', kind: 'sticker', data: 'data:image/svg+xml;base64,AAAA' }] });
    expect(parsePackage(text).assets).toEqual([]);
  });

  it('장에 쓴 그림 이름을 모은다', () => {
    const items = [{ type: 'sticker', id: '1', art: 'frame:sticker-a', x: 0, y: 0, size: 1, rotation: 0 }, { type: 'sticker', id: '2', art: 'sticker-b', x: 0, y: 0, size: 1, rotation: 0 }, dot('x')] as Item[];
    expect(assetIdsOf(items).sort()).toEqual(['sticker-a', 'sticker-b']);
  });
});
