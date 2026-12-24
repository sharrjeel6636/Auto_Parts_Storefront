import type { CollectionConfig } from 'payload'
import { adminOnly, adminOrSelf, allowField, hasRole, STAFF_ROLES } from '../lib/access'

export const Users: CollectionConfig = {
  slug: 'users',
  auth: true,
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'role'],
  },
  access: {
    admin: ({ req }) => hasRole(req.user, STAFF_ROLES),
    read: adminOrSelf,
    create: adminOnly,
    update: adminOrSelf,
    delete: adminOnly,
    unlock: adminOnly,
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation, req }) => {
        // The first account comes from the "create first user" screen, where nobody is logged in yet.
        // Without this it would be a customer and nobody could open /admin.
        if (data && operation === 'create' && !req.user) {
          const { totalDocs } = await req.payload.count({ collection: 'users', req })
          if (totalDocs === 0) data.role = 'admin'
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'role',
      type: 'select',
      options: [
        { label: 'Admin', value: 'admin' },
        { label: 'Data Entry', value: 'data_entry' },
        { label: 'Checker', value: 'checker' },
        { label: 'Orders', value: 'orders' },
        { label: 'Customer', value: 'customer' },
        { label: 'Wholesale', value: 'wholesale' },
      ],
      defaultValue: 'customer',
      required: true,
      access: {
        create: allowField(['admin']),
        update: allowField(['admin']),
      },
    },
  ],
}
