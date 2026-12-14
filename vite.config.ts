import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' để build chạy được ở mọi đường dẫn (GitHub Pages, mở file tĩnh...)
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    environment: 'node',
  },
} as never)
