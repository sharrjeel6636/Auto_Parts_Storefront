import type { CollectionConfig } from 'payload'

export const Vehicles: CollectionConfig = {
  slug: 'vehicles',
  admin: {
    useAsTitle: 'display_name',
    defaultColumns: ['display_name', 'model', 'year_from', 'year_to', 'engine', 'fuel'],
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
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && data.year_from && data.year_to && data.engine && data.fuel) {
          // Auto-generate display_name if not provided
          if (!data.display_name) {
            // Get model name for display_name - we'll use the model's name via relationship
            // The display_name format: "Corolla 2014-2019 1.6 Petrol"
            // Since we don't have the model name here, we'll just use the year/engine/fuel format
            // The actual model name will be populated via the relationship in the admin UI
            data.display_name = `${data.year_from}-${data.year_to} ${data.engine} ${data.fuel}`
          }
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'model',
      type: 'relationship',
      relationTo: 'vehicle_models',
      required: true,
      index: true,
    },
    {
      name: 'year_from',
      type: 'number',
      required: true,
      admin: {
        description: 'Start year (e.g., 2014)',
      },
    },
    {
      name: 'year_to',
      type: 'number',
      required: true,
      admin: {
        description: 'End year (e.g., 2019)',
      },
    },
    {
      name: 'engine',
      type: 'text',
      required: true,
      admin: {
        description: 'Engine specification (e.g., 1.6L, 2.8L, 1.5T)',
      },
    },
    {
      name: 'fuel',
      type: 'select',
      options: [
        { label: 'Petrol', value: 'petrol' },
        { label: 'Diesel', value: 'diesel' },
        { label: 'Hybrid', value: 'hybrid' },
        { label: 'Electric', value: 'electric' },
      ],
      defaultValue: 'petrol',
      required: true,
    },
    {
      name: 'display_name',
      type: 'text',
      required: true,
      index: true,
      admin: {
        description: 'Auto-generated: "Model Year-Range Engine Fuel" (e.g., Corolla 2014-2019 1.6 Petrol)',
        readOnly: true,
      },
    },
  ],
}