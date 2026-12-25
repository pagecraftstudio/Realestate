import { describe, it, expect } from 'vitest'
import { InviteUserSchema, UpdateUserSchema } from './users.schema.js'

describe('tenant role assignment', () => {
  it('never allows SUPER_ADMIN', () => {
    expect(UpdateUserSchema.safeParse({ role: 'SUPER_ADMIN' }).success).toBe(false)
    expect(InviteUserSchema.shape.role.safeParse('SUPER_ADMIN').success).toBe(false)
    expect(UpdateUserSchema.safeParse({ role: 'SALES_AGENT' }).success).toBe(true)
  })
})
