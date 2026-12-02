import type { CollectionConfig } from 'payload'

export const PartRequests: CollectionConfig = {
  slug: 'part_requests',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'car', 'status', 'createdAt'],
  },
  access: {
    read: () => true,
    create: () => true, // Customers can submit part requests
    update: ({ req: { user } }) => {
      if (!user) return false
      return ['admin', 'orders'].includes(user.role)
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      return user.role === 'admin'
    },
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
      admin: {
        description: 'Customer phone number for contact',
      },
    },
    {
      name: 'car',
      type: 'text',
      required: true,
      admin: {
        description: 'Vehicle description (e.g., Toyota Corolla 2018 1.6 Petrol)',
      },
    },
    {
      name: 'photo',
      type: 'text',
      admin: {
        description: 'URL to uploaded photo of the needed part',
      },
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
    {
      name: 'notes',
      type: 'textarea',
      admin: {
        description: 'Staff notes on sourcing status',
      },
    },
  ],
}