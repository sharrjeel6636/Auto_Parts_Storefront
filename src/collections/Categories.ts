import type { CollectionConfig } from 'payload'
import { catalogueAccess } from '../lib/access'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'parent', 'sort_order'],
  },
  access: catalogueAccess,
  fields: [
    {
      name: 'parent',
      type: 'relationship',
      relationTo: 'categories',
      index: true,
      admin: {
        description: 'Parent category for tree structure (e.g., Brakes > Brake Pads)',
      },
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
      type: 'text',
      admin: {
        description: 'Icon name (e.g., Disc, Filter, Settings, Cpu, Zap, Compass, Thermometer, Activity, Layout, Key, Star)',
      },
    },
    {
      name: 'sort_order',
      type: 'number',
      defaultValue: 0,
      admin: {
        description: 'Display order for tiles on Home screen',
      },
    },
  ],
}
