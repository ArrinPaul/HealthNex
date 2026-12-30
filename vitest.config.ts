import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    testTimeout: 20000, // route tests import heavy modules; 5s was flaky on slow machines
    exclude: ['**/node_modules/**', '**/.next/**', 'e2e/**'],
    setupFiles: ['./src/test/setup.ts'],
    // Hermetic test env: results must not depend on the developer's shell or CI variables.
    env: {
      JWT_SECRET: 'fallback-dev-secret-key-change-in-production-minimum-32-chars',
      GROQ_API_KEY: '',
      // Unit tests must not wait on the network: give up on the shared limiter almost at once.
      RATE_LIMIT_SHARED_TIMEOUT_MS: '30',
      SERVER_API_SECRET: 'test-server-secret-0123456789abcdef',
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
