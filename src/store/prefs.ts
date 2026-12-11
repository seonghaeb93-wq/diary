// 꾸밈 설정(테마, 표지, 인덱스, 도구함 위치). 필기와 달리 작아서 localStorage에 둔다.
import { cleanPrefs, type Prefs } from './backupFormat';

const KEY = 'diary.prefs';
const listeners = new Set<() => void>();

function load(): Prefs {
  try {
    return cleanPrefs(JSON.parse(localStorage.getItem(KEY) ?? '{}'));
  } catch (cause) {
    console.warn('설정을 읽지 못해 기본값을 씁니다.', cause);
    return cleanPrefs({});
  }
}

let current = load();

// 다른 창에서 바꾼 설정을 따라간다. 그러지 않으면 다음 저장이 그 변경을 덮는다.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY) return;
    current = load();
    listeners.forEach((listener) => listener());
  });
}

export const prefs = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get: () => current,
  set(change: Partial<Prefs>) {
    current = { ...current, ...change };
    try {
      localStorage.setItem(KEY, JSON.stringify(current));
    } catch (cause) {
      console.error('설정을 저장하지 못했습니다.', cause);
    }
    listeners.forEach((listener) => listener());
  },
};
