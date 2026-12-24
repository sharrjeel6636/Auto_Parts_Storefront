import type { Access, CollectionConfig, Field, FieldAccess } from 'payload'
import { describe, expect, it, vi } from 'vitest'
import { Addresses } from '../../src/collections/Addresses'
import { Brands } from '../../src/collections/Brands'
import { Categories } from '../../src/collections/Categories'
import { Customers } from '../../src/collections/Customers'
import { FitmentRelations } from '../../src/collections/FitmentRelations'
import { GarageVehicles } from '../../src/collections/GarageVehicles'
import { ImportJobs } from '../../src/collections/ImportJobs'
import { Media } from '../../src/collections/Media'
import { Orders } from '../../src/collections/Orders'
import { PartNumberAliases } from '../../src/collections/PartNumberAliases'
import { PartRequests } from '../../src/collections/PartRequests'
import { Parts } from '../../src/collections/Parts'
import { Payments } from '../../src/collections/Payments'
import { PriceTiers } from '../../src/collections/PriceTiers'
import { ReturnRequests } from '../../src/collections/ReturnRequests'
import { SearchLogs } from '../../src/collections/SearchLogs'
import { Settings } from '../../src/collections/Settings'
import { Shipments } from '../../src/collections/Shipments'
import { Users } from '../../src/collections/Users'
import { VehicleMakes } from '../../src/collections/VehicleMakes'
import { VehicleModels } from '../../src/collections/VehicleModels'
import { Vehicles } from '../../src/collections/Vehicles'
import { WholesaleAccounts } from '../../src/collections/WholesaleAccounts'

const EVERYONE = ['anonymous', 'customer', 'wholesale', 'admin', 'data_entry', 'checker', 'orders'] as const
type Who = (typeof EVERYONE)[number]
const STAFF: Who[] = ['admin', 'data_entry', 'checker', 'orders']

const requestAs = (who: Who) => ({ user: who === 'anonymous' ? null : { id: 7, role: who } })

/** Everyone for whom the rule returns exactly true. */
function allowed(rule: Access | FieldAccess | undefined): Who[] {
  if (!rule) throw new Error('No access rule is set, so Payload would use its default')
  return EVERYONE.filter((who) => rule({ req: requestAs(who) } as never) === true)
}

function field(collection: CollectionConfig, name: string) {
  const found = collection.fields.find((f: Field) => 'name' in f && f.name === name)
  if (!found || !('access' in found) || !found.access) throw new Error(`No access on field ${name}`)
  return found.access as { create?: FieldAccess; read?: FieldAccess; update?: FieldAccess }
}

describe('Customer and order data', () => {
  const collections = [Orders, Customers, Addresses, Payments, Shipments, ReturnRequests, PartRequests, GarageVehicles]

  it.each(collections.map((c) => [c.slug, c] as const))('%s is only for admin and orders', (_, { access }) => {
    expect(allowed(access?.read)).toEqual(['admin', 'orders'])
    expect(allowed(access?.create)).toEqual(['admin', 'orders'])
    expect(allowed(access?.update)).toEqual(['admin', 'orders'])
    expect(allowed(access?.delete)).toEqual(['admin'])
  })

  it.each([WholesaleAccounts, PriceTiers].map((c) => [c.slug, c] as const))(
    '%s is read by admin and orders and changed by admin',
    (_, { access }) => {
      expect(allowed(access?.read)).toEqual(['admin', 'orders'])
      for (const rule of [access?.create, access?.update, access?.delete]) expect(allowed(rule)).toEqual(['admin'])
    }
  )
})

describe('Catalogue', () => {
  it.each([Categories, Brands, VehicleMakes, VehicleModels, Vehicles].map((c) => [c.slug, c] as const))(
    '%s is public to read and maintained by admin and data entry',
    (_, { access }) => {
      expect(allowed(access?.read)).toEqual([...EVERYONE])
      expect(allowed(access?.create)).toEqual(['admin', 'data_entry'])
      expect(allowed(access?.update)).toEqual(['admin', 'data_entry'])
      expect(allowed(access?.delete)).toEqual(['admin'])
    }
  )

  it('fitment is staff only, and data entry can add but not change rows', () => {
    expect(allowed(FitmentRelations.access?.read)).toEqual(STAFF)
    expect(allowed(FitmentRelations.access?.create)).toEqual(['admin', 'data_entry', 'checker'])
    expect(allowed(FitmentRelations.access?.update)).toEqual(['admin', 'checker'])
    expect(allowed(FitmentRelations.access?.delete)).toEqual(['admin'])
  })

  it('part number aliases are staff only', () => {
    expect(allowed(PartNumberAliases.access?.read)).toEqual(STAFF)
    expect(allowed(PartNumberAliases.access?.create)).toEqual(['admin', 'data_entry'])
    expect(allowed(PartNumberAliases.access?.update)).toEqual(['admin', 'data_entry'])
  })
})

describe('Parts', () => {
  it('shows staff every part and everyone else only published ones', () => {
    expect(allowed(Parts.access?.read)).toEqual(STAFF)
    for (const who of ['anonymous', 'customer', 'wholesale'] as const) {
      expect(Parts.access?.read?.({ req: requestAs(who) } as never)).toEqual({ status: { equals: 'published' } })
    }
  })

  it('is not writable by orders staff or the public', () => {
    expect(allowed(Parts.access?.create)).toEqual(['admin', 'data_entry'])
    expect(allowed(Parts.access?.update)).toEqual(['admin', 'data_entry', 'checker'])
    expect(allowed(Parts.access?.delete)).toEqual(['admin'])
  })

  it('shows cost only to admin and data entry', () => {
    const { create, read, update } = field(Parts, 'cost')
    for (const rule of [create, read, update]) expect(allowed(rule)).toEqual(['admin', 'data_entry'])
  })

  it('shows the reorder level only to staff', () => {
    expect(allowed(field(Parts, 'reorder_level').read)).toEqual(STAFF)
  })
})

describe('Settings, media and logs', () => {
  it('settings are read by staff and changed by admin', () => {
    expect(allowed(Settings.access?.read)).toEqual(STAFF)
    expect(allowed(Settings.access?.update)).toEqual(['admin'])
  })

  it('media cannot be uploaded by customers', () => {
    expect(allowed(Media.access?.create)).toEqual(['admin', 'data_entry', 'checker'])
    expect(allowed(Media.access?.update)).toEqual(['admin', 'data_entry', 'checker'])
    expect(allowed(Media.access?.delete)).toEqual(['admin'])
  })

  it('search logs are read by admin and never written over the API', () => {
    expect(allowed(SearchLogs.access?.read)).toEqual(['admin'])
    expect(allowed(SearchLogs.access?.create)).toEqual([])
    expect(allowed(SearchLogs.access?.update)).toEqual([])
  })
})

describe('Users', () => {
  it('only staff can open /admin', () => {
    expect(allowed(Users.access?.admin as Access)).toEqual(STAFF)
  })

  it.each(['read', 'update'] as const)('%s: admins reach everyone, others only themselves', (operation) => {
    const rule = Users.access?.[operation]
    expect(allowed(rule)).toEqual(['admin'])
    expect(rule?.({ req: requestAs('anonymous') } as never)).toBe(false)
    for (const who of ['data_entry', 'checker', 'orders', 'customer'] as const) {
      expect(rule?.({ req: requestAs(who) } as never)).toEqual({ id: { equals: 7 } })
    }
  })

  it('only admins create, delete and unlock users and set roles', () => {
    for (const rule of [Users.access?.create, Users.access?.delete, Users.access?.unlock]) {
      expect(allowed(rule)).toEqual(['admin'])
    }
    expect(allowed(field(Users, 'role').create)).toEqual(['admin'])
    expect(allowed(field(Users, 'role').update)).toEqual(['admin'])
  })

  const runHook = async (user: unknown, totalDocs: number) => {
    const data = { role: 'customer' }
    const req = { user, payload: { count: vi.fn().mockResolvedValue({ totalDocs }) } }
    await Users.hooks?.beforeValidate?.[0]({ data, operation: 'create', req } as never)
    return data.role
  }

  it('makes the first account an admin, and only the first', async () => {
    expect(await runHook(null, 0)).toBe('admin')
    expect(await runHook(null, 1)).toBe('customer')
    expect(await runHook({ id: 1, role: 'admin' }, 1)).toBe('customer')
  })
})

describe('Import endpoints', () => {
  const endpoints = ImportJobs.endpoints || []

  it('covers both endpoints', () => {
    expect(endpoints.map(({ method, path }) => `${method} ${path}`)).toEqual(['post /dry-run', 'post /confirm/:id'])
  })

  it.each(endpoints.map((e) => [e.path, e] as const))('%s: 401 without login, 403 for other roles', async (_, { handler }) => {
    // Without a body or route id the allowed roles get past the check and fail later.
    const statusFor = async (who: Who) => {
      try {
        return (await handler({ ...requestAs(who), routeParams: {} } as never)).status
      } catch {
        return 'past the check'
      }
    }
    expect(await statusFor('anonymous')).toBe(401)
    for (const who of ['orders', 'customer', 'wholesale'] as const) expect(await statusFor(who)).toBe(403)
    for (const who of ['admin', 'data_entry', 'checker'] as const) {
      expect([400, 'past the check']).toContain(await statusFor(who))
    }
  })
})
