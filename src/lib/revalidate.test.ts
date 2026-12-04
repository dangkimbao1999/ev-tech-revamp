import { revalidateTag } from 'next/cache'
import { expect, test, vi } from 'vitest'
import { Products } from '@/collections/catalog'
import { CATALOG, flushCatalog } from './revalidate'

test('CMS edits flush the shared lists immediately, and never break a save outside Next', () => {
  Products.hooks!.afterChange![0]({} as never)
  expect(revalidateTag).toHaveBeenCalledWith(CATALOG, { expire: 0 })
  vi.mocked(revalidateTag).mockImplementationOnce(() => {
    throw new Error('static generation store missing')
  })
  expect(() => flushCatalog()).not.toThrow()
})
