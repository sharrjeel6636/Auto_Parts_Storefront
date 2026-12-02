import type { CollectionConfig } from 'payload'

export const GarageVehicles: CollectionConfig = {
  slug: 'garage_vehicles',
  admin: {
    useAsTitle: 'nickname',
    defaultColumns: ['nickname', 'customer', 'vehicle', 'session_id'],
  },
  access: {
    read: () => true,
    create: () => true, // Customers can add their own vehicles
    update: ({ req: { user } }) => {
      if (!user) return false
      return ['admin', 'orders'].includes(user.role)
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      return user.role === 'admin'
    },
  },
  fields: [
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'customers',
      index: true,
      admin: {
        description: 'Linked customer (optional for guest sessions)',
      },
    },
    {
      name: 'session_id',
      type: 'text',
      index: true,
      admin: {
        description: 'Anonymous session ID for guest users',
      },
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
      admin: {
        description: 'User-friendly name (e.g., "My Corolla", "Work Hilux")',
      },
    },
  ],
}