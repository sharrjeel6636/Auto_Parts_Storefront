import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { fileURLToPath } from 'url'

import { Vehicles } from './collections/Vehicles'
import { Categories } from './collections/Categories'
import { Parts } from './collections/Parts'
import { FitmentRelations } from './collections/FitmentRelations'
import { Orders } from './collections/Orders'
import { Settings } from './collections/Settings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: 'users',
  },
  collections: [
    {
      slug: 'users',
      auth: true,
      access: {
        read: () => true,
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
            { label: 'Staff', value: 'staff' },
            { label: 'Wholesale', value: 'wholesale' },
            { label: 'Customer', value: 'customer' },
          ],
          defaultValue: 'customer',
          required: true,
        },
      ],
    },
    Vehicles,
    Categories,
    Parts,
    FitmentRelations,
    Orders,
  ],
  globals: [Settings],
  editor: lexicalEditor({}),
  secret: process.env.PAYLOAD_SECRET || 'fallback-secret-key-123456',
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || 'postgres://postgres:password@localhost:5432/hm_traders',
    },
  }),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
