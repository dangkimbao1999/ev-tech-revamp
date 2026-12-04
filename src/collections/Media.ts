import type { CollectionConfig } from 'payload'
import { flushHooks } from '../lib/revalidate'

export const Media: CollectionConfig = {
  slug: 'media',
  hooks: flushHooks,
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  upload: true,
}
