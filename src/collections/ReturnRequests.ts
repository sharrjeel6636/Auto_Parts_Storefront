import type { CollectionConfig } from 'payload'

export const ReturnRequests: CollectionConfig = {
  slug: 'return_requests',
  admin: {
    useAsTitle: 'reason',
    defaultColumns: ['order', 'status', 'reason'],
  },
  access: {
    read: () => true,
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
    },
  ],
}
