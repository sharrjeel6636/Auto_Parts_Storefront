import type { CollectionConfig } from 'payload'

export const FitmentRelations: CollectionConfig = {
  slug: 'fitment',
  admin: {
    useAsTitle: 'position_note',
    defaultColumns: ['part', 'vehicle', 'verified', 'verified_by'],
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => {
      if (!user) return false
      return ['admin', 'data_entry', 'checker'].includes(user.role)
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      return ['admin', 'checker'].includes(user.role)
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      return user.role === 'admin'
    },
  },
  hooks: {
    beforeChange: [
      ({ data, req, operation }) => {
        // Populate createdBy on create
        if (operation === 'create' && req.user) {
          data.createdBy = req.user.id
        }
        return data
      },
    ],
    beforeValidate: [
      async ({ data, req, originalDoc }) => {
        if (!data) return data

        const user = req.user as unknown as { id: string | number; role: string } | undefined
        const part = data.part || originalDoc?.part
        const vehicle = data.vehicle || originalDoc?.vehicle

        // Rule: Fitment is unique per (part, vehicle)
        if (part && vehicle) {
          const partId = typeof part === 'object' ? part.id : part
          const vehicleId = typeof vehicle === 'object' ? vehicle.id : vehicle
          const existing = await req.payload.find({
            collection: 'fitment',
            where: {
              and: [
                { part: { equals: partId } },
                { vehicle: { equals: vehicleId } },
              ],
            },
          })
          const duplicates = existing.docs.filter((doc) => String(doc.id) !== String(originalDoc?.id))
          if (duplicates.length > 0) {
            throw new Error('Validation Error: Fitment must be unique per part and vehicle combination.')
          }
        }

        const isVerified = data.verified !== undefined ? data.verified : originalDoc?.verified
        const wasVerified = originalDoc?.verified === true
        const verifiedBy = data.verified_by !== undefined ? data.verified_by : originalDoc?.verified_by

        // Rule: Only users with the Checker role can set verified
        if (isVerified && !wasVerified) {
          // Only enforce on transition to verified
          if (!user || user.role !== 'checker') {
            if (user?.role === 'data_entry') {
              throw new Error('Validation Error: Data entry staff cannot verify fitment.')
            }
            if (user?.role !== 'admin') {
              throw new Error('Validation Error: Only users with the Checker role can set fitment as verified.')
            }
          }

          // Rule: The checker must be a different person from whoever created the row
          const createdBy = originalDoc?.createdBy || data.createdBy || user?.id
          const actualVerifiedBy = verifiedBy || user?.id

          if (createdBy && actualVerifiedBy && String(createdBy) === String(actualVerifiedBy)) {
            throw new Error('Validation Error: The checker must be a different person from whoever created the fitment row.')
          }

          // Auto-set verified_by to current user if not provided
          if (!data.verified_by && user) {
            data.verified_by = user.id
          }

          if (!data.verified_at) {
            data.verified_at = new Date().toISOString()
          }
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
      name: 'vehicle',
      type: 'relationship',
      relationTo: 'vehicles',
      required: true,
      index: true,
    },
    {
      name: 'position_note',
      type: 'text',
    },
    {
      name: 'verified',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'verified_by',
      type: 'relationship',
      relationTo: 'users',
    },
    {
      name: 'verified_at',
      type: 'date',
    },
    {
      name: 'source',
      type: 'text',
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      admin: {
        position: 'sidebar',
      },
    },
  ],
}
