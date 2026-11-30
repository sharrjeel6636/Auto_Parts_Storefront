import type { CollectionConfig } from 'payload'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'parent', 'sort_order'],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'parent',
      type: 'relationship',
      relationTo: 'categories',
      index: true,
    },
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'icon',
      type: 'text', // icon name or URL
    },
    {
      name: 'sort_order',
      type: 'number',
      defaultValue: 0,
    },
  ],
}
