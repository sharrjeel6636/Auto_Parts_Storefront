import type { CollectionConfig } from 'payload'
import { normalizePartNumber } from '../lib/normalizer'

export const PartNumberAliases: CollectionConfig = {
  slug: 'part_number_aliases',
  admin: {
    useAsTitle: 'number',
    defaultColumns: ['number', 'normalised_number', 'type', 'part'],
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
        if (data && data.number) {
          data.normalised_number = normalizePartNumber(data.number)
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'part',
      type: 'relationship',
      relationTo: 'parts',
      required: true,
      index: true,
    },
    {
      name: 'number',
      type: 'text',
      required: true,
      index: true,
      admin: {
        description: 'Alternative part number (OEM, aftermarket, or supplier)',
      },
    },
    {
      name: 'normalised_number',
      type: 'text',
      index: true,
      admin: {
        readOnly: true,
        description: 'Auto-computed: uppercase, spaces/dashes/dots/underscores removed',
      },
    },
    {
      name: 'type',
      type: 'select',
      options: [
        { label: 'OEM', value: 'OEM' },
        { label: 'Aftermarket', value: 'aftermarket' },
        { label: 'Supplier', value: 'supplier' },
      ],
      defaultValue: 'aftermarket',
      required: true,
    },
  ],
}