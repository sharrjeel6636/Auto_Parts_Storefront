import type { CollectionConfig } from 'payload'
import { adminOnly } from '../lib/access'

export const SearchLogs: CollectionConfig = {
  slug: 'search_logs',
  admin: {
    useAsTitle: 'query',
    defaultColumns: ['query', 'result_count', 'vehicle', 'created_at'],
    hidden: true, // Hidden from admin sidebar by default
  },
  access: {
    read: adminOnly,
    // The server writes these through the Local API.
    create: () => false,
    update: () => false,
    delete: adminOnly,
  },
  fields: [
    {
      name: 'query',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'result_count',
      type: 'number',
      defaultValue: 0,
      min: 0,
    },
    {
      name: 'vehicle',
      type: 'relationship',
      relationTo: 'vehicles',
      index: true,
    },
    {
      name: 'created_at',
      type: 'date',
      defaultValue: () => new Date().toISOString(),
      admin: {
        readOnly: true,
      },
    },
  ],
}
