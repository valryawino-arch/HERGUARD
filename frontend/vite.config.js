
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/HERGUARD/',
  devtools: {
    apply: 'serve',
  },
  plugins: [react()],
})
