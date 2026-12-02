import type { CollectionConfig } from 'payload'

export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'number',
    defaultColumns: ['number', 'customer', 'status', 'payment_status', 'totals', 'createdAt'],
  },
  access: {
    read: () => true,
    create: () => true, // Customers can create orders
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
      admin: {
        description: 'Unique order number (e.g., ORD-2024-001)',
      },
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
      index: true,
      admin: {
        description: 'Vehicle for fitment verification at order time',
      },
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
      min: 0,
      admin: {
        description: 'Order total in PKR',
      },
    },
    {
      name: 'advance_required',
      type: 'number',
      defaultValue: 0,
      min: 0,
      admin: {
        description: 'Required advance payment in PKR (for heavy/costly items)',
      },
    },
    {
      name: 'advance_paid',
      type: 'number',
      defaultValue: 0,
      min: 0,
      admin: {
        description: 'Advance amount already paid in PKR',
      },
    },
    {
      name: 'courier',
      type: 'text',
      admin: {
        description: 'Courier company name (e.g., TCS, Leopard, M&P)',
      },
    },
    {
      name: 'tracking',
      type: 'text',
      admin: {
        description: 'Tracking number from courier',
      },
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
          min: 1,
          required: true,
        },
        {
          name: 'price',
          type: 'number',
          required: true,
          min: 0,
          admin: {
            description: 'Price per unit at time of order (PKR)',
          },
        },
        {
          name: 'fit_status_at_order',
          type: 'select',
          options: [
            { label: 'Select your car', value: 'select_car' },
            { label: 'Fits your car', value: 'fits' },
            { label: 'Does not fit', value: 'nofit' },
            { label: 'Confirm fit on WhatsApp', value: 'confirm_whatsapp' },
          ],
          admin: {
            description: 'Fitment status captured at order time',
          },
        },
      ],
    },
  ],
}