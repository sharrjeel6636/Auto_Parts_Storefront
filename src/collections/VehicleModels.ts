import type { CollectionConfig } from 'payload'

export const VehicleModels: CollectionConfig = {
  slug: 'vehicle_models',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'make'],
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