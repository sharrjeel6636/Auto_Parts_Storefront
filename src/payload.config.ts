import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { fileURLToPath } from 'url'

import { VehicleMakes } from './collections/VehicleMakes'
import { VehicleModels } from './collections/VehicleModels'
import { Vehicles } from './collections/Vehicles'
import { Categories } from './collections/Categories'
import { Brands } from './collections/Brands'
import { Parts } from './collections/Parts'
import { PartNumberAliases } from './collections/PartNumberAliases'
import { FitmentRelations } from './collections/FitmentRelations'
import { Customers } from './collections/Customers'
import { GarageVehicles } from './collections/GarageVehicles'
import { Addresses } from './collections/Addresses'
import { Orders } from './collections/Orders'
import { Payments } from './collections/Payments'
import { Shipments } from './collections/Shipments'
import { ReturnRequests } from './collections/ReturnRequests'
import { WholesaleAccounts } from './collections/WholesaleAccounts'
import { PriceTiers } from './collections/PriceTiers'
import { SearchLogs } from './collections/SearchLogs'
import { PartRequests } from './collections/PartRequests'
import { ImportJobs } from './collections/ImportJobs'
import { Settings } from './collections/Settings'
import { Media } from './collections/Media'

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
            { label: 'Data Entry', value: 'data_entry' },
            { label: 'Checker', value: 'checker' },
            { label: 'Orders', value: 'orders' },
            { label: 'Customer', value: 'customer' },
            { label: 'Wholesale', value: 'wholesale' },
          ],
          defaultValue: 'customer',
          required: true,
        },
      ],
    },
    Media,
    VehicleMakes,
    VehicleModels,
    Vehicles,
    Categories,
    Brands,
    Parts,
    PartNumberAliases,
    FitmentRelations,
    Customers,
    GarageVehicles,
    Addresses,
    Orders,
    Payments,
    Shipments,
    ReturnRequests,
    WholesaleAccounts,
    PriceTiers,
    SearchLogs,
    PartRequests,
    ImportJobs,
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
