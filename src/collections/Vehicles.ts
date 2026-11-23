import type { CollectionConfig } from 'payload'

export const Vehicles: CollectionConfig = {
  slug: 'vehicles',
  admin: {
    useAsTitle: 'model',
    defaultColumns: ['make', 'model', 'yearStart', 'yearEnd', 'engine'],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'make',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'model',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'yearStart',
      type: 'number',
      required: true,
    },
    {
      name: 'yearEnd',
      type: 'number',
      required: true,
    },
    {
      name: 'engine',
      type: 'text',
      required: true,
    },
    {
      name: 'fuelType',
      type: 'select',
      options: [
        { label: 'Petrol', value: 'petrol' },
        { label: 'Diesel', value: 'diesel' },
        { label: 'Hybrid', value: 'hybrid' },
        { label: 'Electric', value: 'electric' },
      ],
      defaultValue: 'petrol',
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
