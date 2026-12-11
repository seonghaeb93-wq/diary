// 새로 배포되면 오른쪽 위에 "업데이트"를 띄운다. 누르면 새 버전으로 바꾸고 새로고침한다.
// 누르기 전에는 바꾸지 않는다(필기 중 새로고침 방지).
import { RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { isNative } from '../store/standalone';

/** 켜 둔 채로도 새 버전을 알 수 있게 살피는 간격(ms) */
const EVERY = 10 * 60_000;

/** 안드로이드 앱은 새 앱(APK)을 설치해서 바꾸므로 이 단추가 없다. */
export const UpdateButton = () => (isNative ? null : <Updater />);

function Updater() {
  const [ready, setReady] = useState(false);
  const apply = useRef<(() => void) | null>(null);

  useEffect(() => {
    let registration: ServiceWorkerRegistration | undefined;
    const update = registerSW({
      onNeedRefresh: () => setReady(true),
      onRegisteredSW: (_url, found) => {
        registration = found;
      },
    });
    apply.current = () => void update(true);
    // 오프라인이면 실패하는 것이 정상이다.
    const check = () => {
      if (document.visibilityState === 'visible') registration?.update().catch(() => {});
    };
    document.addEventListener('visibilitychange', check);
    const timer = window.setInterval(check, EVERY);
    return () => {
      document.removeEventListener('visibilitychange', check);
      clearInterval(timer);
    };
  }, []);

  if (!ready) return null;
  return (
    <button className="update" onClick={() => apply.current?.()}>
      <RefreshCw size={16} aria-hidden />
      업데이트
    </button>
  );
}
