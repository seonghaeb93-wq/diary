import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // 상대 경로: 깃허브 Pages의 어떤 저장소 이름에서도 동작한다.
  base: './',
  plugins: [react()],
});
