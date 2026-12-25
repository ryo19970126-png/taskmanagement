import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // ポートは固定。使用中なら、別のポートに移らず失敗させる
    port: 5173,
    strictPort: true,
    // 画面からの /api で始まる依頼を、バックエンドへ取り次ぐ
    proxy: { '/api': 'http://127.0.0.1:8080' },
  },
})
