/**
 * The web app reads every list as { data, meta }. Some services return { items, total, … }
 * or { data, total, … }, which crashed those screens; normalise in one place.
 */
export function listEnvelope(payload: unknown): unknown {
  if (!payload || typeof payload !== 'object') return payload
  const { items, data, total, page, limit, pages, meta, ...rest } = payload as Record<string, any>
  const list = Array.isArray(items) ? items : Array.isArray(data) ? data : null
  const count = meta?.total ?? total
  if (!list || typeof count !== 'number') return payload
  const size = meta?.limit ?? limit
  return {
    ...rest,
    data: list,
    meta: {
      page: meta?.page ?? page,
      limit: size,
      total: count,
      pages: meta?.pages ?? meta?.totalPages ?? pages ?? Math.ceil(count / size),
    },
  }
}
