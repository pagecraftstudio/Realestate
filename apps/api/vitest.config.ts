import { configDefaults, defineConfig } from 'vitest/config'
import { httpSuites } from './vitest.integration.config.js'

export default defineConfig({
  test: {
    globals: true,
    // These need a real database; they run in the integration config.
    exclude: [...configDefaults.exclude, 'test/**', `src/modules/${httpSuites}/__tests__/*.test.ts`],
    environment: 'node',
    testTimeout: 30_000,
    hookTimeout: 30_000,
    // Run serially — tests share DB state
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } },
  },
})
