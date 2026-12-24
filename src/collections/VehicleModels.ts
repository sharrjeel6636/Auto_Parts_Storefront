import type { CollectionConfig } from 'payload'
import { catalogueAccess } from '../lib/access'

export const VehicleModels: CollectionConfig = {
  slug: 'vehicle_models',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'make'],
  },
  access: catalogueAccess,
  fields: [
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
      name: 'make',
      type: 'relationship',
      relationTo: 'vehicle_makes',
      required: true,
      index: true,
    },
  ],
}
