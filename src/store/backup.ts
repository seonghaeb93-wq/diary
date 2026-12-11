// 필기를 파일 하나로 내보내고 다시 가져온다.
// 가져오기는 합치기만 한다. 지금 있는 필기는 지우거나 덮어쓰지 않는다.
import { backupAge, isColor, makeBackup, mergeColors, mergeItems, parseBackup } from './backupFormat';
import { assets } from './assets';
import { prefs } from './prefs';
import { store } from './surfaces';

const COLORS = 'diary.customColors';
const LAST = 'diary.lastBackup';

/** 백업할 때가 지났으면 알릴 말, 아니면 빈 문자열 */
export async function backupReminder(): Promise<string> {
  const days = backupAge(Number(localStorage.getItem(LAST)) || 0, await store.all(), Date.now());
  return days === null ? '' : `백업하지 않은 필기가 ${days}일째예요. 위쪽의 ↓ 단추로 파일을 받아 두세요.`;
}

function savedColors(): (string | null)[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(COLORS) ?? '[]');
    return Array.isArray(saved) ? saved.map((c) => (isColor(c) ? c : null)) : [];
  } catch {
    return [];
  }
}

const two = (n: number) => String(n).padStart(2, '0');

/** 내려받기를 시작하고 사용자에게 알릴 말을 돌려준다. */
export async function exportBackup(): Promise<string> {
  const now = new Date();
  const backup = makeBackup(await store.all(), savedColors(), now, assets.all(), prefs.get());
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `diary-backup-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}.json`;
  link.click();
  localStorage.setItem(LAST, String(now.getTime()));
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  // 앱 안의 브라우저는 파일 저장을 막는 경우가 있다.
  if (/KAKAOTALK/i.test(navigator.userAgent)) return '카카오톡 안에서는 파일이 저장되지 않을 수 있어요. 크롬이나 설치한 앱에서 열어 주세요.';
  return `백업 파일을 내려받습니다. 다운로드 폴더를 확인해 주세요. (필기·꾸미기가 있는 곳 ${backup.surfaces.length}곳)`;
}

export async function importBackup(file: File): Promise<string> {
  const backup = parseBackup(await file.text());
  await assets.restore(backup.assets);
  const added = await store.merge(backup.surfaces, mergeItems);
  // 설정은 지금 것을 두고, 없는 인덱스만 더한다.
  prefs.set({ bookmarks: { ...backup.prefs.bookmarks, ...prefs.get().bookmarks } });
  localStorage.setItem(COLORS, JSON.stringify(mergeColors(savedColors(), backup.customColors)));
  return added ? `백업에서 획·꾸미기 ${added}개를 가져왔습니다.` : '새로 가져올 필기가 없습니다. 이미 모두 있어요.';
}

/** 파일 고르기 창을 연다. 버튼을 누른 순간에 불러야 열린다. */
export function chooseBackup(done: (message: string) => void) {
  const input = document.createElement('input');
  input.type = 'file';
  input.onchange = () => {
    const file = input.files?.[0];
    if (!file) return;
    importBackup(file).then(done, (cause: unknown) => {
      console.error('백업을 가져오지 못했습니다.', cause);
      done(cause instanceof Error ? cause.message : '백업을 가져오지 못했습니다.');
    });
  };
  input.click();
}
