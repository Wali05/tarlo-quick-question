import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base so dist/ works under any subpath (GitHub Pages included).
export default defineConfig({
  base: './',
  plugins: [react()],
})
