import { defineConfig } from 'vitest/config'

// Pruebas de integración contra una base de datos Supabase REAL (local).
// Requieren `npx supabase start` y las variables de tests/db/.env.test (ver README).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/db/**/*.test.ts'],
    testTimeout: 30000,
    hookTimeout: 60000,
    fileParallelism: false,
  },
})
