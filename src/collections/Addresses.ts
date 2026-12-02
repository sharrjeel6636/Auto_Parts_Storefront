import type { CollectionConfig } from 'payload'

export const Addresses: CollectionConfig = {
  slug: 'addresses',
  admin: {
    useAsTitle: 'city',
    defaultColumns: ['customer', 'city', 'address', 'landmark'],
  },
  access: {
    read: () => true,
    create: () => true, // Customers can add their own addresses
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