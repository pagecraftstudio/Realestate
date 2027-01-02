import { prisma } from '../../lib/prisma.js'
import { writeAudit } from '../../lib/audit.js'
import { BUCKETS, MAX_FILE_SIZE_BYTES, deleteFile, getPublicUrl, uploadPropertyImage } from '../../lib/storage.js'
import type { AuthUser } from '../../types/auth.js'

export const MAX_UNIT_PHOTOS = 20

export class PhotoError extends Error {
  constructor(message: string, readonly statusCode: number) { super(message); this.name = 'PhotoError' }
}

/** Decided by the file's first bytes: these end up on public pages, and the sent type is only a claim. */
export function imageType(b: Buffer): { mimeType: string; ext: string } | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mimeType: 'image/jpeg', ext: '.jpg' }
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mimeType: 'image/png', ext: '.png' }
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return { mimeType: 'image/webp', ext: '.webp' }
  return null
}

async function findUnit(actor: AuthUser, unitId: string) {
  const unit = await prisma.unit.findFirst({
    where: { id: unitId, organizationId: actor.organizationId },
    select: { projectId: true, imageUrls: true },
  })
  if (!unit) throw new PhotoError('Unit not found', 404)
  return unit
}

export async function addPhoto(actor: AuthUser, unitId: string, body: Buffer) {
  const unit = await findUnit(actor, unitId)
  if (unit.imageUrls.length >= MAX_UNIT_PHOTOS) throw new PhotoError(`A unit can have ${MAX_UNIT_PHOTOS} photos`, 409)
  const type = imageType(body)
  if (!type) throw new PhotoError('Use a JPEG, PNG or WebP picture', 400)
  if (body.length > MAX_FILE_SIZE_BYTES) throw new PhotoError('The picture is too large', 413)

  const { publicUrl } = await uploadPropertyImage({
    organizationId: actor.organizationId, projectId: unit.projectId, unitId,
    body, mimeType: type.mimeType, originalName: `photo${type.ext}`,
  })
  const saved = await prisma.unit.update({ where: { id: unitId }, data: { imageUrls: { push: publicUrl } }, select: { imageUrls: true } })
  await writeAudit(prisma, actor, 'UPDATE', 'Unit', unitId, undefined, { photoAdded: publicUrl })
  return saved
}

/** Removing takes effect on the public listing at once; adding waits for the next submission. */
export async function removePhoto(actor: AuthUser, unitId: string, url: string) {
  const unit = await findUnit(actor, unitId)
  if (!unit.imageUrls.includes(url)) throw new PhotoError('Photo not found', 404)
  const imageUrls = unit.imageUrls.filter((u) => u !== url)
  await prisma.unit.update({ where: { id: unitId }, data: { imageUrls } })

  const listing = await prisma.marketplaceListing.findFirst({ where: { unitId, organizationId: actor.organizationId }, select: { snapshot: true } })
  const snapshot = listing?.snapshot as { images?: string[] } | undefined
  if (snapshot?.images?.includes(url)) {
    await prisma.marketplaceListing.update({ where: { unitId }, data: { snapshot: { ...snapshot, images: snapshot.images.filter((u) => u !== url) } } })
  }

  // Only a file this unit uploaded is deleted: the list can also hold links typed or imported.
  const own = getPublicUrl(`orgs/${actor.organizationId}/units/${unitId}/`, BUCKETS.PROPERTY)
  if (url.startsWith(own)) {
    const key = `orgs/${actor.organizationId}/units/${unitId}/${url.slice(own.length)}`
    await deleteFile(key, BUCKETS.PROPERTY).catch((err) => console.error('[photos] file left behind:', err))
  }
  await writeAudit(prisma, actor, 'UPDATE', 'Unit', unitId, undefined, { photoRemoved: url })
  return { imageUrls }
}
