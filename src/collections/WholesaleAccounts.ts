import type { CollectionConfig } from 'payload'

export const WholesaleAccounts: CollectionConfig = {
  slug: 'wholesale_accounts',
  admin: {
    useAsTitle: 'customer',
    defaultColumns: ['customer', 'status', 'credit_limit', 'createdAt'],
    group: 'Phase 2 (Future)',
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => {
      if (!user) return false
      return user.role === 'admin'
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      return user.role === 'admin'
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      return user.role === 'admin'
    },
  },
  fields: [
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'customers',
      required: true,
      unique: true,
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
      min: 0,
      admin: {
        description: 'Credit limit in PKR for this wholesale account',
      },
    },
    // Future Phase 2 fields - kept for schema but unused
    {
      name: 'price_tier',
      type: 'relationship',
      relationTo: 'price_tiers',
      admin: {
        description: 'Price tier for this wholesale account (Phase 2)',
        readOnly: true,
      },
    },
    {
      name: 'notes',
      type: 'textarea',
      admin: {
        description: 'Internal notes about this wholesale account',
      },
    },
  ],
}