import type { CollectionConfig } from 'payload'
import { orderAccess } from '../lib/access'

export const ReturnRequests: CollectionConfig = {
  slug: 'return_requests',
  admin: {
    useAsTitle: 'reason',
    defaultColumns: ['order', 'status', 'reason', 'createdAt'],
  },
  access: orderAccess,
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
