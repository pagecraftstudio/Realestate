import { beforeEach, describe, expect, it, vi } from 'vitest'

const db = vi.hoisted(() => ({
  unit: { findFirst: vi.fn(), update: vi.fn() },
  marketplaceListing: { findFirst: vi.fn(), update: vi.fn() },
  auditLog: { create: vi.fn() },
}))
const storage = vi.hoisted(() => ({
  BUCKETS: { PROPERTY: 'p' }, MAX_FILE_SIZE_BYTES: 10,
  getPublicUrl: (key: string) => `https://x/${key}`,
  uploadPropertyImage: vi.fn(async () => ({ publicUrl: 'https://x/new.jpg' })),
  deleteFile: vi.fn(async () => {}),
}))
vi.mock('../../../lib/prisma.js', () => ({ prisma: db }))
vi.mock('../../../lib/storage.js', () => storage)

import { UpdateUnitSchema } from '../../units/units.schema.js'
import { addPhoto, imageType, removePhoto } from '../../units/units.photos.js'

const actor = { userId: 'u', organizationId: 'o', role: 'COMPANY_ADMIN' } as never
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0])

beforeEach(() => {
  vi.clearAllMocks()
  db.unit.findFirst.mockResolvedValue({ projectId: 'pr', imageUrls: [] })
  db.unit.update.mockResolvedValue({ imageUrls: ['https://x/new.jpg'] })
})

describe('unit photos', () => {
  it('reads the type from the file itself', () => {
    expect(imageType(jpeg)?.mimeType).toBe('image/jpeg')
    expect(imageType(Buffer.from('<svg onload=alert(1)>'))).toBeNull()
  })

  it('only touches the caller company unit, and refuses other files and big ones', async () => {
    await expect(addPhoto(actor, 'x', Buffer.from('hello'))).rejects.toMatchObject({ statusCode: 400 })
    await expect(addPhoto(actor, 'x', Buffer.concat([jpeg, Buffer.alloc(20)]))).rejects.toMatchObject({ statusCode: 413 })
    db.unit.findFirst.mockResolvedValue(null)
    await expect(addPhoto(actor, 'x', jpeg)).rejects.toMatchObject({ statusCode: 404 })
    expect(db.unit.findFirst.mock.calls[0]![0].where).toEqual({ id: 'x', organizationId: 'o' })
    expect(storage.uploadPropertyImage).not.toHaveBeenCalled()
  })

  it('removes from the unit, the published listing and storage', async () => {
    const url = 'https://x/orgs/o/units/x/1.jpg'
    db.unit.findFirst.mockResolvedValue({ imageUrls: [url, 'https://elsewhere/2.jpg'] })
    db.marketplaceListing.findFirst.mockResolvedValue({ snapshot: { price: 1, images: [url] } })
    await removePhoto(actor, 'x', url)
    expect(db.marketplaceListing.update.mock.calls[0]![0].data.snapshot).toEqual({ price: 1, images: [] })
    expect(storage.deleteFile).toHaveBeenCalledWith('orgs/o/units/x/1.jpg', 'p')
    storage.deleteFile.mockClear()
    await removePhoto(actor, 'x', 'https://elsewhere/2.jpg')
    expect(storage.deleteFile).not.toHaveBeenCalled()
  })

  it('a unit edit that does not mention photos leaves them alone', () => {
    expect(UpdateUnitSchema.parse({ view: 'sea' }).imageUrls).toBeUndefined()
  })
})
