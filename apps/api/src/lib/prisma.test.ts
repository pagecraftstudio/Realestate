import { describe, expect, it } from 'vitest'
import { pooledUrl } from './prisma.js'

describe('pooledUrl', () => {
  it('raises a single-connection limit and leaves other urls alone', () => {
    expect(pooledUrl('postgres://h/db?pgbouncer=true&connection_limit=1')).toBe('postgres://h/db?pgbouncer=true&connection_limit=5')
    expect(pooledUrl('postgres://h/db?connection_limit=10')).toBe('postgres://h/db?connection_limit=10')
    expect(pooledUrl(undefined)).toBeUndefined()
  })
})
