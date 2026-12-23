import path from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    root:        __dirname,
    include:     ['lib/**/*.test.{ts,tsx}', 'components/**/*.test.{ts,tsx}'],
    globals:     true,
    environment: 'node',
  },
})
