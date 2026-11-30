import type { CollectionConfig } from 'payload'

export const Brands: CollectionConfig = {
  slug: 'brands',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'origin_country', 'is_genuine'],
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
      name: 'origin_country',
      type: 'text',
    },
    {
      name: 'is_genuine',
      type: 'checkbox',
      defaultValue: false,
      label: 'Genuine / OEM Brand',
    },
  ],
}
