import type { CollectionConfig } from 'payload'

export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['id', 'customerName', 'phone', 'total', 'paymentMethod', 'paymentStatus', 'orderStatus', 'createdAt'],
  },
  access: {
    read: () => true,
    create: () => true,
  },
  fields: [
    {
      name: 'customerName',
      type: 'text',
      required: true,
    },
    {
      name: 'phone',
      type: 'text',
      required: true, // Pakistani mobile number validation
    },
    {
      name: 'shippingAddress',
      type: 'textarea',
      required: true,
    },
    {
      name: 'city',
      type: 'text',
      required: true,
    },
    {
      name: 'vehicleSnapshot',
      type: 'json',
      required: true, // Frozen Make, Model, Year, Engine at order time
    },
    {
      name: 'items',
      type: 'array',
      required: true,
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
          required: true,
        },
        {
          name: 'frozenPrice',
          type: 'number',
          required: true,
        },
        {
          name: 'frozenFitStatus',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'subtotal',
      type: 'number',
      required: true,
    },
    {
      name: 'shippingFee',
      type: 'number',
      required: true,
      defaultValue: 300, // PKR
    },
    {
      name: 'advanceRequired',
      type: 'number',
      required: true,
      defaultValue: 0,
    },
    {
      name: 'total',
      type: 'number',
      required: true,
    },
    {
      name: 'paymentMethod',
      type: 'select',
      options: [
        { label: 'Cash on Delivery (COD)', value: 'cod' },
        { label: 'Bank Transfer', value: 'bank_transfer' },
      ],
      required: true,
    },
    {
      name: 'paymentStatus',
      type: 'select',
      options: [
        { label: 'Pending Advance', value: 'pending_advance' },
        { label: 'Advance Paid', value: 'advance_paid' },
        { label: 'COD Pending', value: 'cod_pending' },
      ],
      defaultValue: 'pending_advance',
      required: true,
    },
    {
      name: 'orderStatus',
      type: 'select',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Confirmed', value: 'confirmed' },
        { label: 'Dispatched', value: 'dispatched' },
        { label: 'Delivered', value: 'delivered' },
        { label: 'Cancelled', value: 'cancelled' },
      ],
      defaultValue: 'new',
      required: true,
    },
  ],
}
