import type { CollectionConfig } from 'payload'
import { normalizePartNumber } from '../lib/normalizer'

export const PartNumberAliases: CollectionConfig = {
  slug: 'part_number_aliases',
  admin: {
    useAsTitle: 'number',
    defaultColumns: ['number', 'type', 'part'],
  },
  access: {
    read: () => true,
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
    },
    {
      name: 'normalised_number',
      type: 'text',
      index: true,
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
