import type { CollectionConfig } from 'payload'

export const PriceTiers: CollectionConfig = {
  slug: 'price_tiers',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'discount_percent', 'description'],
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
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
      admin: {
        description: 'Price tier name (e.g., Silver, Gold, Platinum)',
      },
    },
    {
      name: 'discount_percent',
      type: 'number',
      required: true,
      defaultValue: 0,
      min: 0,
      max: 100,
      admin: {
        description: 'Discount percentage applied to retail price (0-100)',
      },
    },
    {
      name: 'description',
      type: 'textarea',
      admin: {
        description: 'Description of this price tier benefits',
      },
    },
  ],
}