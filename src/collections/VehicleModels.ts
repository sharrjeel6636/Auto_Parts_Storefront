import type { CollectionConfig } from 'payload'

export const VehicleModels: CollectionConfig = {
  slug: 'vehicle_models',
  admin: {
    useAsTitle: 'name',
  },
  access: {
    read: () => true,
  },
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
