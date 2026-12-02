import type { CollectionConfig } from 'payload'
import { normalizePartNumber } from '../lib/normalizer'

export const Parts: CollectionConfig = {
  slug: 'parts',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['sku', 'part_number', 'title', 'category', 'brand', 'price_pkr', 'stock', 'status', 'fitment_complete'],
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => {
      if (!user) return false
      return ['admin', 'data_entry'].includes(user.role)
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      // Orders cannot edit parts (they can only view)
      if (user.role === 'orders') return false
      return ['admin', 'data_entry', 'checker'].includes(user.role)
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
          // Normalize part_number on every save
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
      admin: {
        description: 'Unique stock keeping unit (e.g., HM-PART-1001)',
      },
    },
    {
      name: 'part_number',
      type: 'text',
      required: true,
      index: true,
      admin: {
        description: 'Manufacturer part number (e.g., 04465-02220)',
      },
    },
    {
      name: 'part_number_normalised',
      type: 'text',
      index: true,
      admin: {
        readOnly: true,
        description: 'Auto-computed: uppercase, spaces/dashes/dots/underscores removed',
      },
    },
    {
      name: 'title',
      type: 'text',
      required: true,
      index: true,
      admin: {
        description: 'Display title for the part',
      },
    },
    {
      name: 'keywords_en',
      type: 'textarea',
      label: 'Keywords (English)',
      admin: {
        description: 'Search keywords in English (e.g., brake pad rotor disc)',
      },
    },
    {
      name: 'keywords_ur',
      type: 'textarea',
      label: 'Keywords (Roman Urdu)',
      admin: {
        description: 'Search keywords in Roman Urdu (e.g., brake pad rotor disc)',
      },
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
      admin: {
        description: 'Country of origin (e.g., Japan, Germany, China)',
      },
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
      type: 'text',
      admin: {
        description: 'Position on vehicle (e.g., Front, Rear, Left, Right, Front Left, Rear Right)',
      },
    },
    {
      name: 'pieces_per_set',
      type: 'number',
      defaultValue: 1,
      min: 1,
      admin: {
        description: 'Number of pieces in a set (e.g., 4 for brake pads set)',
      },
    },
    {
      name: 'specs',
      type: 'textarea',
      admin: {
        description: 'Technical specifications',
      },
    },
    {
      name: 'warranty_months',
      type: 'number',
      defaultValue: 0,
      min: 0,
      admin: {
        description: 'Warranty period in months',
      },
    },
    {
      name: 'price_pkr',
      type: 'number',
      required: true,
      min: 0,
      access: {
        update: ({ req: { user } }) => {
          if (!user) return false
          // Rule: Orders cannot edit prices
          if (user.role === 'orders') return false
          return ['admin', 'data_entry', 'checker'].includes(user.role)
        },
      },
      admin: {
        description: 'Selling price in PKR',
      },
    },
    {
      name: 'cost',
      type: 'number',
      min: 0,
      admin: {
        description: 'Cost price in PKR',
      },
    },
    {
      name: 'stock',
      type: 'number',
      defaultValue: 0,
      min: 0,
      required: true,
      admin: {
        description: 'Current stock quantity',
      },
    },
    {
      name: 'reorder_level',
      type: 'number',
      defaultValue: 5,
      min: 0,
      admin: {
        description: 'Stock level to trigger reorder',
      },
    },
    {
      name: 'weight_kg',
      type: 'number',
      defaultValue: 0.5,
      min: 0,
      admin: {
        description: 'Weight in kilograms for shipping calculation',
      },
    },
    {
      name: 'is_heavy',
      type: 'checkbox',
      defaultValue: false,
      label: 'Heavy / Costly Flag',
      admin: {
        description: 'Flag for heavy or costly items requiring advance payment',
      },
    },
    {
      name: 'fitment_complete',
      type: 'checkbox',
      defaultValue: false,
      label: 'Fitment Complete Flag',
      admin: {
        description: 'When true, missing fitment rows = "Does not fit" for those vehicles',
      },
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
      admin: {
        description: 'At least one photo required for publishing',
      },
    },
  ],
}