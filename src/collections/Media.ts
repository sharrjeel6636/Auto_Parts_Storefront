import type { CollectionConfig } from 'payload'
import { adminOnly, allow, anyone, IMPORT_ROLES } from '../lib/access'

export const Media: CollectionConfig = {
  slug: 'media',
  upload: {
    staticDir: 'media',
    mimeTypes: ['image/*', 'text/csv', 'application/pdf'],
  },
  access: {
    read: anyone,
    create: allow(IMPORT_ROLES),
    update: allow(IMPORT_ROLES),
    delete: adminOnly,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
    },
  ],
}
