import type { CollectionConfig } from 'payload'

export const Brands: CollectionConfig = {
  slug: 'brands',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'origin_country', 'is_genuine'],
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => {
      if (!user) return false
      return ['admin', 'data_entry'].includes(user.role)
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      return ['admin', 'data_entry'].includes(user.role)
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
    },
    {
      name: 'origin_country',
      type: 'text',
      admin: {
        description: 'Country of origin (e.g., Japan, Germany, USA, China)',
      },
    },
    {
      name: 'is_genuine',
      type: 'checkbox',
      defaultValue: false,
      label: 'Genuine / OEM Brand',
      admin: {
        description: 'True for genuine or OEM brands. Used for the Genuine chip display.',
      },
    },
  ],
}