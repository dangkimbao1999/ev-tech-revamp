import { beforeEach, expect, test } from 'vitest'
import { catalog, fakePayload, SETTINGS, textOf } from '@/test/helpers'
import { usePayload } from '@/test/payload-slot'
import AllSystems from './page'

beforeEach(() => {
  usePayload(fakePayload(catalog(), SETTINGS))
})

test('lists everything, sidebar filters by system', async () => {
  const el = await AllSystems({ searchParams: Promise.resolve({}) })
  expect((el.props as any).where).toEqual({ and: [] })
  const side = textOf((el.props as any).side)
  expect(side).toContain('Hệ thống phanh')
  expect(side).toContain('/he-thong/he-thong-phanh')
})
