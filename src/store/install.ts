// 브라우저가 "설치할 수 있음"을 알려 줄 때만 설치 버튼을 보여 준다.
interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

let pending: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  pending = event as InstallPromptEvent;
  emit();
});
window.addEventListener('appinstalled', () => {
  pending = null;
  emit();
});

export const install = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  available: () => pending !== null,
  run() {
    // 같은 안내는 한 번만 쓸 수 있다.
    pending?.prompt().catch((cause) => console.error('설치 창을 열지 못했습니다.', cause));
    pending = null;
    emit();
  },
};
