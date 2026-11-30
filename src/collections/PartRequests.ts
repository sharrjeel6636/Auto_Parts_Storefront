import type { CollectionConfig } from 'payload'

export const PartRequests: CollectionConfig = {
  slug: 'part_requests',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'car', 'status'],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'phone',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'car',
      type: 'text',
      required: true,
    },
    {
      name: 'photo',
      type: 'text',
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Sourced', value: 'sourced' },
        { label: 'Unavailable', value: 'unavailable' },
      ],
      defaultValue: 'pending',
      required: true,
    },
  ],
}
