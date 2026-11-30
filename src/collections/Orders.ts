import type { CollectionConfig } from 'payload'

export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'number',
    defaultColumns: ['number', 'customer', 'status', 'payment_status', 'totals'],
  },
  access: {
    read: () => true,
    create: () => true,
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
      name: 'number',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'customers',
      required: true,
      index: true,
    },
    {
      name: 'vehicle',
      type: 'relationship',
      relationTo: 'vehicles',
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Confirmed', value: 'confirmed' },
        { label: 'Processing', value: 'processing' },
        { label: 'Shipped', value: 'shipped' },
        { label: 'Delivered', value: 'delivered' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
      defaultValue: 'pending',
      required: true,
    },
    {
      name: 'payment_method',
      type: 'select',
      options: [
        { label: 'Cash on Delivery', value: 'cod' },
        { label: 'Bank Transfer', value: 'bank_transfer' },
      ],
      defaultValue: 'cod',
      required: true,
    },
    {
      name: 'payment_status',
      type: 'select',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Advance Paid', value: 'advance_paid' },
        { label: 'Paid in Full', value: 'paid' },
        { label: 'Failed', value: 'failed' },
      ],
      defaultValue: 'pending',
      required: true,
    },
    {
      name: 'totals',
      type: 'number',
      required: true,
    },
    {
      name: 'advance_required',
      type: 'number',
      defaultValue: 0,
    },
    {
      name: 'advance_paid',
      type: 'number',
      defaultValue: 0,
    },
    {
      name: 'courier',
      type: 'text',
    },
    {
      name: 'tracking',
      type: 'text',
    },
    {
      name: 'items',
      type: 'array',
      fields: [
        {
          name: 'part',
          type: 'relationship',
          relationTo: 'parts',
          required: true,
        },
        {
          name: 'quantity',
          type: 'number',
          defaultValue: 1,
          required: true,
        },
        {
          name: 'price',
          type: 'number',
          required: true,
        },
        {
          name: 'fit_status_at_order',
          type: 'text',
        },
      ],
    },
  ],
}
