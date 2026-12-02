import type { CollectionConfig } from 'payload'

export const Customers: CollectionConfig = {
  slug: 'customers',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'type', 'whatsapp_opt_in'],
  },
  access: {
    read: () => true,
    create: () => true, // Public registration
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
        description: 'Phone number in international format (e.g., +923001234567)',
      },
    },
    {
      name: 'whatsapp_opt_in',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description: 'Customer consents to WhatsApp notifications',
      },
    },
    {
      name: 'type',
      type: 'select',
      options: [
        { label: 'Retail', value: 'retail' },
        { label: 'Wholesale', value: 'wholesale' },
      ],
      defaultValue: 'retail',
      required: true,
    },
  ],
}