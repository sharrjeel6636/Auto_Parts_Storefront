import type { CollectionConfig } from 'payload'

export const FitmentRelations: CollectionConfig = {
  slug: 'fitment-relations',
  admin: {
    defaultColumns: ['part', 'vehicle', 'status'],
  },
  access: {
    read: () => true,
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
      name: 'vehicle',
      type: 'relationship',
      relationTo: 'vehicles',
      required: true,
      index: true,
    },
    {
      name: 'status',
      type: 'select',
      options: [
        { label: 'Verified Fit', value: 'verified_fit' },
        { label: 'Unverified', value: 'unverified' },
      ],
      defaultValue: 'verified_fit',
      required: true,
    },
  ],
}
