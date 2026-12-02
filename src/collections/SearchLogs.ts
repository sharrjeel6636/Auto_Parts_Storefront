import type { CollectionConfig } from 'payload'

export const SearchLogs: CollectionConfig = {
  slug: 'search_logs',
  admin: {
    useAsTitle: 'query',
    defaultColumns: ['query', 'result_count', 'vehicle', 'created_at'],
    hidden: true, // Hidden from admin sidebar by default
  },
  access: {
    read: ({ req: { user } }) => {
      if (!user) return false
      return user.role === 'admin'
    },
    create: () => true, // System creates search logs
    update: () => false,
    delete: ({ req: { user } }) => {
      if (!user) return false
      return user.role === 'admin'
    },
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