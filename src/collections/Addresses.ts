import type { CollectionConfig } from 'payload'
import { orderAccess } from '../lib/access'

export const Addresses: CollectionConfig = {
  slug: 'addresses',
  admin: {
    useAsTitle: 'city',
    defaultColumns: ['customer', 'city', 'address', 'landmark'],
  },
  access: orderAccess,
  fields: [
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'customers',
      required: true,
      index: true,
    },
    {
      name: 'city',
      type: 'text',
      required: true,
      index: true,
      admin: {
        description: 'City name (e.g., Karachi, Lahore, Islamabad)',
      },
    },
    {
      name: 'address',
      type: 'textarea',
      required: true,
      admin: {
        description: 'Full street address',
      },
    },
    {
      name: 'landmark',
      type: 'text',
      admin: {
        description: 'Nearby landmark for easier delivery',
      },
    },
  ],
}
