import type { CollectionConfig } from 'payload'
import { orderAccess } from '../lib/access'

export const Shipments: CollectionConfig = {
  slug: 'shipments',
  admin: {
    useAsTitle: 'tracking_number',
    defaultColumns: ['order', 'courier', 'tracking_number', 'status', 'createdAt'],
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
      name: 'courier',
      type: 'text',
      required: true,
      admin: {
        description: 'Courier company (e.g., TCS, Leopard, M&P, Pakistan Post)',
      },
    },
    {
      name: 'tracking_number',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        description: 'Tracking number from courier',
      },
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Dispatched', value: 'dispatched' },
        { label: 'In Transit', value: 'in_transit' },
        { label: 'Delivered', value: 'delivered' },
        { label: 'Returned', value: 'returned' },
      ],
      defaultValue: 'dispatched',
      required: true,
    },
  ],
}
