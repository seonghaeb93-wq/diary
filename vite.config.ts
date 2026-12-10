import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // 상대 경로: 깃허브 Pages의 어떤 저장소 이름에서도 동작한다.
  base: './',
  plugins: [
    react(),
    // 홈 화면 설치와 오프라인 사용. 새 버전은 앱을 모두 닫았다 열면 적용된다(필기 중 새로고침 방지).
    VitePWA({
      manifest: {
        name: '손글씨 다이어리',
        short_name: '다이어리',
        lang: 'ko',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'landscape',
        background_color: '#eceae6',
        theme_color: '#eceae6',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
