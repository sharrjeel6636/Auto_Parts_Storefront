import type { CollectionConfig } from 'payload'

export const Vehicles: CollectionConfig = {
  slug: 'vehicles',
  admin: {
    useAsTitle: 'display_name',
    defaultColumns: ['display_name', 'model', 'year_from', 'year_to', 'engine', 'fuel'],
  },
  access: {
    read: () => true,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && data.year_from && data.year_to && data.engine && data.fuel) {
          // Auto-generate display_name if not provided
          if (!data.display_name) {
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
    },
    {
      name: 'year_to',
      type: 'number',
      required: true,
    },
    {
      name: 'engine',
      type: 'text',
      required: true,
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
    },
  ],
}
