import type { CollectionConfig } from 'payload'

export const ReturnRequests: CollectionConfig = {
  slug: 'return_requests',
  admin: {
    useAsTitle: 'reason',
    defaultColumns: ['order', 'status', 'reason', 'createdAt'],
  },
  access: {
    read: () => true,
    create: () => true, // Customers can create return requests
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
      name: 'order',
      type: 'relationship',
      relationTo: 'orders',
      required: true,
      index: true,
    },
    {
      name: 'reason',
      type: 'textarea',
      required: true,
      admin: {
        description: 'Reason for return (e.g., wrong part, damaged, not as described)',
      },
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Requested', value: 'requested' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' },
        { label: 'Completed', value: 'completed' },
      ],
      defaultValue: 'requested',
      required: true,
    },
    {
      name: 'notes',
      type: 'textarea',
      admin: {
        description: 'Internal notes for processing the return',
      },
    },
  ],
}