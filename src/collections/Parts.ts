import type { CollectionConfig } from 'payload'
import { normalizePartNumber } from '../lib/normalizer'

export const Parts: CollectionConfig = {
  slug: 'parts',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['sku', 'part_number', 'title', 'price_pkr', 'stock', 'status'],
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => {
      if (!user) return false
      return ['admin', 'data_entry'].includes(user.role)
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      return ['admin', 'data_entry', 'checker', 'orders'].includes(user.role)
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      return user.role === 'admin'
    },
  },
  hooks: {
    beforeValidate: [
      ({ data, originalDoc }) => {
        if (data) {
          if (data.part_number) {
            data.part_number_normalised = normalizePartNumber(data.part_number)
          }

          // Rule: A part with no photo or no price cannot be published
          const photos = data.photos || originalDoc?.photos
          const price = data.price_pkr !== undefined ? data.price_pkr : originalDoc?.price_pkr
          const status = data.status || originalDoc?.status

          if (status === 'published') {
            if (!photos || photos.length === 0 || !price || price <= 0) {
              throw new Error('Validation Error: A published part must have at least one photo and a price greater than 0.')
            }
          }
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'sku',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'part_number',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'part_number_normalised',
      type: 'text',
      index: true,
    },
    {
      name: 'title',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'keywords_en',
      type: 'textarea',
      label: 'Keywords (English)',
    },
    {
      name: 'keywords_ur',
      type: 'textarea',
      label: 'Keywords (Roman Urdu)',
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
      index: true,
    },
    {
      name: 'brand',
      type: 'relationship',
      relationTo: 'brands',
      required: true,
      index: true,
    },
    {
      name: 'origin',
      type: 'text',
    },
    {
      name: 'condition',
      type: 'select',
      options: [
        { label: 'New', value: 'new' },
        { label: 'Refurbished', value: 'refurbished' },
        { label: 'Used', value: 'used' },
      ],
      defaultValue: 'new',
      required: true,
    },
    {
      name: 'position',
      type: 'text', // e.g. Front, Rear, Left, Right
    },
    {
      name: 'pieces_per_set',
      type: 'number',
      defaultValue: 1,
    },
    {
      name: 'specs',
      type: 'textarea',
    },
    {
      name: 'warranty_months',
      type: 'number',
      defaultValue: 0,
    },
    {
      name: 'price_pkr',
      type: 'number',
      required: true,
      access: {
        update: ({ req: { user } }) => {
          if (!user) return false
          // Rule: Orders cannot edit prices
          if (user.role === 'orders') return false
          return ['admin', 'data_entry', 'checker'].includes(user.role)
        },
      },
    },
    {
      name: 'cost',
      type: 'number',
    },
    {
      name: 'stock',
      type: 'number',
      defaultValue: 0,
      required: true,
    },
    {
      name: 'reorder_level',
      type: 'number',
      defaultValue: 5,
    },
    {
      name: 'weight_kg',
      type: 'number',
      defaultValue: 0.5,
    },
    {
      name: 'is_heavy',
      type: 'checkbox',
      defaultValue: false,
      label: 'Heavy / Costly Flag',
    },
    {
      name: 'fitment_complete',
      type: 'checkbox',
      defaultValue: false,
      label: 'Fitment Complete Flag',
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Draft', value: 'draft' },
        { label: 'Published', value: 'published' },
        { label: 'Archived', value: 'archived' },
      ],
      defaultValue: 'draft',
      required: true,
    },
    {
      name: 'photos',
      type: 'array',
      fields: [
        {
          name: 'url',
          type: 'text',
          required: true,
        },
      ],
    },
  ],
}
