import type { CollectionConfig } from 'payload'
import { normalizePartNumber } from '../lib/normalizer'

export const Parts: CollectionConfig = {
  slug: 'parts',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'partNumber', 'price', 'stockStatus', 'fitmentComplete'],
  },
  access: {
    read: () => true,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data && data.partNumber) {
          data.normalizedPartNumber = normalizePartNumber(data.partNumber)
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'partNumber',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'normalizedPartNumber',
      type: 'text',
      index: true,
    },
    {
      name: 'description',
      type: 'textarea',
    },
    {
      name: 'price',
      type: 'number',
      required: true,
    },
    {
      name: 'compareAtPrice',
      type: 'number',
    },
    {
      name: 'stockStatus',
      type: 'select',
      options: [
        { label: 'In Stock', value: 'in_stock' },
        { label: 'Out of Stock', value: 'out_of_stock' },
        { label: 'Special Order', value: 'special_order' },
      ],
      defaultValue: 'in_stock',
      required: true,
    },
    {
      name: 'isHeavyOrCostly',
      type: 'checkbox',
      defaultValue: false,
      label: 'Requires Advance Payment (Heavy/Costly)',
    },
    {
      name: 'advancePercentage',
      type: 'number',
      label: 'Custom Advance % (Leave blank for default global setting)',
    },
    {
      name: 'fitmentComplete',
      type: 'checkbox',
      defaultValue: false,
      label: 'Fitment Data Complete (Enables "Does not fit" for non-matching cars)',
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
    },
    {
      name: 'images',
      type: 'array',
      fields: [
        {
          name: 'url',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'aliases',
      type: 'array',
      fields: [
        {
          name: 'alias',
          type: 'text',
          required: true,
        },
      ],
    },
  ],
}
