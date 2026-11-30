import type { CollectionConfig } from 'payload'

export const PriceTiers: CollectionConfig = {
  slug: 'price_tiers',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'discount_percent'],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
    },
    {
      name: 'discount_percent',
      type: 'number',
      required: true,
      defaultValue: 0,
    },
  ],
}
