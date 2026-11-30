import type { CollectionConfig } from 'payload'

export const Shipments: CollectionConfig = {
  slug: 'shipments',
  admin: {
    useAsTitle: 'tracking_number',
    defaultColumns: ['order', 'courier', 'tracking_number', 'status'],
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
      name: 'courier',
      type: 'text',
      required: true,
    },
    {
      name: 'tracking_number',
      type: 'text',
      required: true,
      index: true,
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
