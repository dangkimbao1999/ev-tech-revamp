import { revalidateTag } from 'next/cache'

/** Cache tag for the shared CMS lists (nav, settings, per-category counts). */
export const CATALOG = 'catalog'

/** Payload hook: CMS edits show up on the next request. No-op outside Next (seed script). */
export const flushCatalog = () => {
  try {
    revalidateTag(CATALOG, { expire: 0 })
  } catch {}
}

export const flushHooks = { afterChange: [flushCatalog], afterDelete: [flushCatalog] }
