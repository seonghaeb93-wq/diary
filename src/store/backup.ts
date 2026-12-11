// 화면이 깨졌을 때 필기를 파일 하나로 내려받는다.
import { isColor, makeBackup } from './backupFormat';
import { assets } from './assets';
import { prefs } from './prefs';
import { store } from './surfaces';

const COLORS = 'diary.customColors';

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
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  // 앱 안의 브라우저는 파일 저장을 막는 경우가 있다.
  if (/KAKAOTALK/i.test(navigator.userAgent)) return '카카오톡 안에서는 파일이 저장되지 않을 수 있어요. 크롬이나 설치한 앱에서 열어 주세요.';
  return `백업 파일을 내려받습니다. 다운로드 폴더를 확인해 주세요. (필기·꾸미기가 있는 곳 ${backup.surfaces.length}곳)`;
}
