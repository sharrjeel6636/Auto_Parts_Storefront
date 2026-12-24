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
import { Users } from './collections/Users'
import { getPayloadSecret, isBuildPhase } from './lib/env'
import { migrations } from './migrations'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: 'users',
    importMap: {
      baseDir: dirname,
    },
  },
  collections: [
    Users,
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
  secret: getPayloadSecret(),
  // Nothing uses GraphQL, so it is not mounted.
  graphQL: {
    disable: true,
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || 'postgres://postgres:password@localhost:5432/hm_traders',
      // Every serverless instance has its own pool, so keep it small and let idle connections go.
      max: 5,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 10_000,
    },
    migrationDir: path.resolve(dirname, 'migrations'),
    // Locally the tables follow the code. In production only the committed migrations change them:
    // pending ones run when the server first connects, but not from the parallel workers of a build.
    push: process.env.NODE_ENV !== 'production',
    prodMigrations: isBuildPhase() ? undefined : migrations,
  }),
  typescript: {
    autoGenerate: false,
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
})
