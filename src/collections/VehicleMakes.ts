import type { CollectionConfig } from 'payload'
import { catalogueAccess } from '../lib/access'

export const VehicleMakes: CollectionConfig = {
  slug: 'vehicle_makes',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug'],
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
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
  ],
}
