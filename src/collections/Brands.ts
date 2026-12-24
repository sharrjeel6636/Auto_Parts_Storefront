import type { CollectionConfig } from 'payload'
import { catalogueAccess } from '../lib/access'

export const Brands: CollectionConfig = {
  slug: 'brands',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'origin_country', 'is_genuine'],
  },
  access: catalogueAccess,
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
