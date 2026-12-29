import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    // The engine is pure TypeScript, so tests need no DOM.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
