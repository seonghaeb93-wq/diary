// 백업 파일의 형식과 합치는 규칙. 저장소를 건드리지 않아 따로 검사할 수 있다.
import type { Item } from '../tools/types';
import type { SurfaceRecord } from './surfaces';

const APP = 'handwriting-diary';
const VERSION = 1;
const SURFACE_ID = /^((month|check):\d{4}-\d{2}|day:\d{4}-\d{2}-\d{2})$/;

export interface Backup {
  app: typeof APP;
  version: number;
  exportedAt: string;
  surfaces: SurfaceRecord[];
  customColors: (string | null)[];
}

export function makeBackup(surfaces: SurfaceRecord[], customColors: (string | null)[], now: Date): Backup {
  return { app: APP, version: VERSION, exportedAt: now.toISOString(), surfaces: surfaces.filter((s) => s.items.length), customColors };
}

export const isColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{3,8}$/i.test(value);

function isItem(value: unknown): value is Item {
  const item = value as Item;
  return (
    item?.type === 'stroke' &&
    typeof item.id === 'string' &&
    ['pen', 'pencil', 'highlighter'].includes(item.tool) &&
    typeof item.color === 'string' &&
    Number.isFinite(item.size) &&
    Array.isArray(item.points) &&
    item.points.length > 0 &&
    item.points.every((p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite))
  );
}

/** 백업 파일이 아니거나 망가졌으면 사용자에게 보여 줄 말을 담아 던진다. */
export function parseBackup(text: string): Backup {
  let data: Backup;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('다이어리 백업 파일이 아닙니다.');
  }
  if (data?.app !== APP || !Array.isArray(data.surfaces)) throw new Error('다이어리 백업 파일이 아닙니다.');
  if (data.version !== VERSION) throw new Error('이 앱보다 새로운 버전의 백업입니다. 앱을 새로 열어 주세요.');
  if (!data.surfaces.every((s) => SURFACE_ID.test(s?.id) && Array.isArray(s.items) && s.items.every(isItem))) {
    throw new Error('백업 파일의 일부가 망가져 있어 가져오지 않았습니다.');
  }
  const colors = Array.isArray(data.customColors) ? data.customColors : [];
  return { ...data, customColors: colors.map((c) => (isColor(c) ? c : null)) };
}

/** 지금 필기에 없는 획만 뒤에 더한다. 더할 것이 없으면 지금 목록을 그대로 돌려준다. */
export function mergeItems(current: Item[], incoming: Item[]): Item[] {
  const known = new Set(current.map((item) => item.id));
  const added = incoming.filter((item) => !known.has(item.id));
  return added.length ? [...current, ...added] : current;
}

/** 저장해 둔 사용자 색의 빈칸만 채운다. */
export function mergeColors(current: (string | null)[], incoming: (string | null)[]): (string | null)[] {
  const slots = Array.from({ length: 4 }, (_, i) => current[i] ?? null);
  const rest = incoming.filter((color) => color && !slots.includes(color));
  return slots.map((slot) => slot ?? rest.shift() ?? null);
}
