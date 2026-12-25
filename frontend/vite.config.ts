import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // 画面からの /api で始まる依頼を、バックエンドへ取り次ぐ
    proxy: { '/api': 'http://127.0.0.1:8080' },
  },
})
