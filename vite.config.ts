import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { attachTables } from './server/tables.ts'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'online-tables',
      configureServer(server) {
        if (server.httpServer) attachTables(server.httpServer)
      },
    },
  ],
  test: {
    // The engine is pure TypeScript, so tests need no DOM.
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
