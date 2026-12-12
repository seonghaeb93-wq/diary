import { database } from './db';
import type { Item } from '../tools/types';
import { takeExact, takeGroup, takeLast, type Change } from './history';

export interface SurfaceRecord {
  id: string; // month:2027-01, check:2027-01, day:2027-01-05
  items: Item[];
  updatedAt: number;
}

const cache = new Map<string, Item[]>();
const loading = new Set<string>();
const listeners = new Set<() => void>();
const undoStack: Change[] = [];
const redoStack: Change[] = [];
let version = 0;
let groups = 0;
let error: string | null = null;

function emit() {
  version++;
  listeners.forEach((listener) => listener());
}

function fail(message: string, cause: unknown) {
  console.error(message, cause);
  error = message;
  emit();
}

/** 같은 다이어리를 연 다른 창(설치한 앱과 크롬 등). 모르고 덮어쓰지 않게 알려 준다. */
const peers = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('diary-surfaces');
if (peers) {
  peers.onmessage = ({ data: id }: MessageEvent<string>) => {
    database
      .then((db) => db.get('surfaces', id) as Promise<SurfaceRecord | undefined>)
      .then((record) => {
        if (!record) return;
        cache.set(id, record.items);
        // 옛 상태로 되돌리면 다른 창에서 쓴 것이 사라지므로 이 장의 기록은 버린다.
        for (const stack of [undoStack, redoStack]) {
          for (let i = stack.length - 1; i >= 0; i--) if (stack[i].id === id) stack.splice(i, 1);
        }
        emit();
      })
      .catch((cause) => fail('다른 창에서 바뀐 필기를 읽지 못했습니다. 새로고침해 주세요.', cause));
  };
}

function write(id: string, items: Item[]) {
  cache.set(id, items);
  emit();
  database
    .then((db) => db.put('surfaces', { id, items, updatedAt: Date.now() } satisfies SurfaceRecord))
    .then(() => peers?.postMessage(id))
    .catch((cause) => fail('저장하지 못했습니다. 저장 공간을 확인해 주세요.', cause));
}

/** 다시 하기 기록은 같은 영역 것만(묶인 것은 함께) 버린다 */
function dropRedo(id: string) {
  const groups = new Set(redoStack.filter((change) => change.id === id && change.group !== undefined).map((change) => change.group));
  for (let i = redoStack.length - 1; i >= 0; i--) if (redoStack[i].id === id || groups.has(redoStack[i].group)) redoStack.splice(i, 1);
}

export const store = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  version: () => version,
  error: () => error,
  /** 아직 불러오는 중이면 undefined */
  items: (id: string) => cache.get(id),

  /** 어느 날에 글이 있는지 알 수 있게 처음에 모두 불러온다. */
  loadAll() {
    return database
      .then((db) => db.getAll('surfaces') as Promise<SurfaceRecord[]>)
      .then((records) => {
        for (const record of records) if (!cache.has(record.id)) cache.set(record.id, record.items);
        emit();
      })
      .catch((cause) => fail('저장된 필기를 불러오지 못했습니다. 새로고침해 주세요.', cause));
  },

  load(id: string) {
    if (cache.has(id) || loading.has(id)) return;
    loading.add(id);
    database
      .then((db) => db.get('surfaces', id) as Promise<SurfaceRecord | undefined>)
      .then((record) => {
        cache.set(id, record?.items ?? []);
        emit();
      })
      // 못 읽은 상태에서 쓰면 기존 내용을 덮어쓰므로 cache를 비워 둔다.
      .catch((cause) => fail('저장된 필기를 불러오지 못했습니다. 새로고침해 주세요.', cause))
      .finally(() => loading.delete(id));
  },

  commit(id: string, items: Item[]) {
    const before = cache.get(id);
    if (!before) return;
    undoStack.push({ id, before, after: items });
    if (undoStack.length > 200) undoStack.shift();
    dropRedo(id);
    write(id, items);
  },

  /** 한 칸에서 빼서 다른 칸에 넣는다. 되돌리기 한 번에 둘 다 돌아간다. */
  transfer(from: string, left: Item[], to: string, joined: Item[]) {
    const [a, b] = [cache.get(from), cache.get(to)];
    if (!a || !b) return false;
    const group = ++groups;
    undoStack.push({ id: from, before: a, after: left, group }, { id: to, before: b, after: joined, group });
    while (undoStack.length > 200) undoStack.shift();
    dropRedo(from);
    dropRedo(to);
    write(from, left);
    write(to, joined);
    return true;
  },

  /** 영역을 비우고 되돌리기 기록에서도 뺀다. 노트를 통째로 없앨 때 */
  erase(id: string) {
    for (const stack of [undoStack, redoStack]) {
      for (let i = stack.length - 1; i >= 0; i--) if (stack[i].id === id) stack.splice(i, 1);
    }
    write(id, []);
  },

  /** 저장된 모든 영역 */
  all: () => database.then((db) => db.getAll('surfaces') as Promise<SurfaceRecord[]>),

  /** 가져온 것을 영역마다 합친다. 달라진 곳은 되돌리기로 취소할 수 있다. 더해진 항목 수를 돌려준다. */
  async merge(records: SurfaceRecord[], combine: (current: Item[], incoming: Item[]) => Item[]) {
    const db = await database;
    let added = 0;
    for (const { id, items } of records) {
      if (!cache.has(id)) cache.set(id, ((await db.get('surfaces', id)) as SurfaceRecord | undefined)?.items ?? []);
      const current = cache.get(id)!;
      const next = combine(current, items);
      if (next === current) continue;
      added += next.length - current.length;
      store.commit(id, next);
    }
    return added;
  },

  /** 방금 저장한 것(after)을 다시 하기 기록 없이 없앤다 */
  discard(id: string, after: Item[]) {
    const change = takeExact(undoStack, id, after);
    if (change) write(id, change.before);
  },

  undo(visible: string[]) {
    const change = takeLast(undoStack, visible);
    if (!change) return;
    for (const one of [change, ...takeGroup(undoStack, change.group)]) {
      redoStack.push(one);
      write(one.id, one.before);
    }
  },
  redo(visible: string[]) {
    const change = takeLast(redoStack, visible);
    if (!change) return;
    for (const one of [change, ...takeGroup(redoStack, change.group)]) {
      undoStack.push(one);
      write(one.id, one.after);
    }
  },
  canUndo: (visible: string[]) => undoStack.some((change) => visible.includes(change.id)),
  canRedo: (visible: string[]) => redoStack.some((change) => visible.includes(change.id)),
};

// 브라우저가 공간이 부족할 때 필기를 지우지 않도록 요청한다.
navigator.storage?.persist?.().catch(() => {});
