import type { CollectionConfig } from 'payload'

export const WholesaleAccounts: CollectionConfig = {
  slug: 'wholesale_accounts',
  admin: {
    useAsTitle: 'customer',
    defaultColumns: ['customer', 'status', 'credit_limit'],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'customers',
      required: true,
      index: true,
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Pending', value: 'pending' },
        { label: 'Active', value: 'active' },
        { label: 'Suspended', value: 'suspended' },
      ],
      defaultValue: 'pending',
      required: true,
    },
    {
      name: 'credit_limit',
      type: 'number',
      defaultValue: 0,
    },
  ],
}
