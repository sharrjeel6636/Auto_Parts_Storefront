import type { CollectionConfig } from 'payload'

export const GarageVehicles: CollectionConfig = {
  slug: 'garage_vehicles',
  admin: {
    useAsTitle: 'nickname',
    defaultColumns: ['nickname', 'customer', 'vehicle', 'session_id'],
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'customers',
    },
    {
      name: 'session_id',
      type: 'text',
      index: true,
    },
    {
      name: 'vehicle',
      type: 'relationship',
      relationTo: 'vehicles',
      required: true,
      index: true,
    },
    {
      name: 'nickname',
      type: 'text',
    },
  ],
}
