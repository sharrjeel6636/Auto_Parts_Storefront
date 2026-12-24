import type { CollectionConfig } from 'payload'
import { orderAccess } from '../lib/access'

export const GarageVehicles: CollectionConfig = {
  slug: 'garage_vehicles',
  admin: {
    useAsTitle: 'nickname',
    defaultColumns: ['nickname', 'customer', 'vehicle', 'session_id'],
  },
  access: orderAccess,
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
