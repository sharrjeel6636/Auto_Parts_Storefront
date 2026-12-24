import type { CollectionConfig, PayloadRequest } from 'payload'
import { catalogueAccess } from '../lib/access'
import { slugify } from '../lib/slug'

/** Two names can give the same slug ("A&B", "A B"), so a number is added until it is free. */
async function uniqueBrandSlug(name: string, req: PayloadRequest): Promise<string> {
  const base = slugify(name) || 'brand'
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`
    const { totalDocs } = await req.payload.count({ collection: 'brands', where: { slug: { equals: slug } }, req })
    if (totalDocs === 0) return slug
  }
}

export const Brands: CollectionConfig = {
  slug: 'brands',
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'slug', 'origin_country', 'is_genuine'],
  },
  access: catalogueAccess,
  hooks: {
    beforeValidate: [
      async ({ data, originalDoc, req }) => {
        // Set once from the name. It stays the same after a rename, because CSV files refer to it.
        if (data && data.name && !originalDoc?.slug) {
          data.slug = await uniqueBrandSlug(data.name, req)
        } else if (data && originalDoc?.slug) {
          data.slug = originalDoc.slug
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
      unique: true,
    },
    {
      name: 'slug',
      type: 'text',
      unique: true,
      index: true,
      admin: {
        readOnly: true,
        description: 'Made from the name. Use it (or the name) in the brand column of a parts CSV.',
      },
    },
    {
      name: 'origin_country',
      type: 'text',
      admin: {
        description: 'Country of origin (e.g., Japan, Germany, USA, China)',
      },
    },
    {
      name: 'is_genuine',
      type: 'checkbox',
      defaultValue: false,
      label: 'Genuine / OEM Brand',
      admin: {
        description: 'True for genuine or OEM brands. Used for the Genuine chip display.',
      },
    },
  ],
}
