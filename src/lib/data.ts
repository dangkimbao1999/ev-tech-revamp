import config from '@payload-config'
import { getPayload } from 'payload'
import type { Where } from 'payload'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import { CATALOG } from './revalidate'
import type { Media, Product, System } from '@/payload-types'

export const db = () => getPayload({ config })

export { fmt } from './fmt'

export const mediaUrl = (m: unknown): string | null =>
  m && typeof m === 'object' && 'url' in m ? ((m as Media).url ?? null) : null

/** Lightweight product shape that client components receive. */
export type Card = { id: number; slug: string; name: string; price: number | null; img: string | null; cat: string; sysSlug: string }

export const toCard = (p: Product): Card => {
  const sys = typeof p.system === 'object' ? (p.system as System) : null
  return {
    id: p.id,
    slug: p.slug || String(p.id),
    name: p.name,
    price: p.price ?? null,
    img: mediaUrl(p.images?.[0]),
    cat: sys?.name || 'Phụ tùng',
    sysSlug: sys?.slug || '',
  }
}

/**
 * Lists every page reuses: cached across requests and instances (Vercel Data Cache), flushed by
 * the CMS hooks in ./revalidate, with an hourly fallback. React cache() dedupes within a request.
 */
// ponytail: one tag for every shared list; split per collection if edit volume makes full flushes costly.
const shared = <T,>(key: string, fn: () => Promise<T>) => cache(unstable_cache(fn, [key], { tags: [CATALOG], revalidate: 3600 }))

export const getSettings = shared('settings', async () => (await db()).findGlobal({ slug: 'settings' }))

export const zaloUrl = (phone?: string | null) => `https://zalo.me/${(phone || '').replace(/\D/g, '')}`

/** EVTECH's real channels, overridden per label by CMS entries that hold a real http(s) link (placeholders like '#' are ignored). */
export const socialsOf = (s: { hotline?: string | null; socials?: { label: string; url: string }[] | null }) => {
  const out = new Map(
    [
      { label: 'Facebook', url: 'https://www.facebook.com/EvtechVietNam' },
      { label: 'Zalo', url: zaloUrl(s.hotline) },
      { label: 'YouTube', url: 'https://youtube.com/@evtech.phutungxedien' },
      { label: 'TikTok', url: 'https://www.tiktok.com/@evtech.vn' },
    ].map((x) => [x.label.toLowerCase(), x]),
  )
  for (const x of s.socials ?? []) if (/^https?:\/\//.test(x.url)) out.set(x.label.toLowerCase(), { label: x.label, url: x.url })
  return [...out.values()]
}

/** The one Zalo link every Zalo button uses: the CMS "Zalo" social link if set, else zalo.me/<hotline>. */
export const zaloOf = (s: Parameters<typeof socialsOf>[0]) => socialsOf(s).find((x) => x.label.toLowerCase() === 'zalo')!.url

export const getNav = shared('nav', async () => {
  const p = await db()
  const [vehicles, systems] = await Promise.all([
    p.find({ collection: 'vehicles', limit: 100, depth: 1 }),
    p.find({ collection: 'systems', limit: 100, depth: 1 }),
  ])
  return { vehicles: vehicles.docs, systems: systems.docs }
})

/** Product count per vehicle / system id, for the category sidebars and pickers. */
export const getCounts = shared('counts', async () => {
  const [p, { vehicles, systems }] = await Promise.all([db(), getNav()])
  const tally = (ids: number[], where: (id: number) => Where) =>
    Promise.all(ids.map(async (id) => [id, (await p.count({ collection: 'products', where: where(id) })).totalDocs] as const)).then(Object.fromEntries) as Promise<Record<number, number>>
  const [byVehicle, bySystem] = await Promise.all([
    tally(vehicles.map((v) => v.id), (id) => ({ vehicles: { contains: id } })),
    tally(systems.map((s) => s.id), (id) => ({ system: { equals: id } })),
  ])
  return { byVehicle, bySystem }
})

export const SORTS = [
  ['new', 'Mới nhất', '-createdAt'],
  ['asc', 'Giá tăng dần', 'price'],
  ['desc', 'Giá giảm dần', '-price'],
  ['name', 'Tên A → Z', 'name'],
] as const

export const PAGE_SIZE = 12

/** Published article count (nav/footer hide 'Bài viết' when there are none). */
export const countArticles = shared('articles', async () => (await (await db()).count({ collection: 'articles', overrideAccess: false })).totalDocs)

export type ListSP = Promise<{ sort?: string; page?: string; q?: string; 'he-thong'?: string }>

/** Combine filters with optional keyword search on name / SKU. */
export const andWhere = (q: string | undefined, ...w: Where[]): Where => ({
  and: [...w, ...(q?.trim() ? [{ or: [{ name: { like: q.trim() } }, { sku: { like: q.trim() } }] }] : [])],
})
