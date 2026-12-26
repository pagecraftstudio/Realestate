import { defineConfig } from 'vitest/config'

// Real PostgreSQL only. Prepare it with test/setup-db.sh first.
export const httpSuites = '{buildings,customers,floors,leads,projects,units}'

export default defineConfig({
  test: {
    include: ['test/**/*.int.test.ts', `src/modules/${httpSuites}/__tests__/*.test.ts`],
    setupFiles: ['test/fake-supabase.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
})
