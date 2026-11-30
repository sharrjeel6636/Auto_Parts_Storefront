import type { CollectionConfig } from 'payload'

export const SearchLogs: CollectionConfig = {
  slug: 'search_logs',
  admin: {
    useAsTitle: 'query',
    defaultColumns: ['query', 'result_count', 'vehicle', 'created_at'],
  },
  access: {
    read: () => true,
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
    },
    {
      name: 'vehicle',
      type: 'relationship',
      relationTo: 'vehicles',
    },
    {
      name: 'created_at',
      type: 'date',
      defaultValue: () => new Date().toISOString(),
    },
  ],
}
