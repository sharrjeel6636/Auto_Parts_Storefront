import { afterEach, describe, expect, it, vi } from 'vitest'
import { Brands } from '../../src/collections/Brands'
import { FitmentRelations } from '../../src/collections/FitmentRelations'
import { assertSeedAllowed, getPayloadSecret } from '../../src/lib/env'
import { slugify } from '../../src/lib/slug'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('Brand slug', () => {
  const save = async (name: string, taken: string[], originalDoc?: { slug: string }) => {
    const data: { name: string; slug?: string } = { name }
    const count = vi.fn(async ({ where }) => ({ totalDocs: taken.includes(where.slug.equals) ? 1 : 0 }))
    await Brands.hooks?.beforeValidate?.[0]({ data, originalDoc, req: { payload: { count } } } as never)
    return data.slug
  }

  it('comes from the name', async () => {
    expect(slugify('Toyota Genuine (OEM)')).toBe('toyota-genuine-oem')
    expect(slugify('Citroën')).toBe('citroen')
    expect(slugify(slugify('Sample Brand A'))).toBe('sample-brand-a')
    expect(await save('Denso', [])).toBe('denso')
  })

  it('is unique', async () => {
    expect(await save('A&B', ['a-b', 'a-b-2'])).toBe('a-b-3')
    expect(await save('ٹویوٹا', [])).toBe('brand')
  })

  it('does not change when the brand is renamed', async () => {
    expect(await save('Denso Japan', [], { slug: 'denso' })).toBe('denso')
  })
})

describe('Fitment verification hook', () => {
  const verify = async (user: object | null, data: object, originalDoc?: object) => {
    const req = { user, payload: { find: vi.fn().mockResolvedValue({ docs: [] }) } }
    return FitmentRelations.hooks?.beforeValidate?.[0]({ data: { verified: true, ...data }, originalDoc, req } as never)
  }
  const checker = { id: 2, role: 'checker' }

  it('lets a checker verify a row someone else created', async () => {
    expect(await verify(checker, {}, { createdBy: 1 })).toMatchObject({ verified: true, verified_by: 2 })
  })

  it('refuses data entry, orders and requests without a user', async () => {
    await expect(verify({ id: 1, role: 'data_entry' }, {}, { createdBy: 3 })).rejects.toThrow('Data entry')
    await expect(verify({ id: 1, role: 'orders' }, {}, { createdBy: 3 })).rejects.toThrow('Checker role')
    await expect(verify(null, {}, { createdBy: 3 })).rejects.toThrow('Checker role')
  })

  it('refuses verifying your own row, also when the request names other people', async () => {
    await expect(verify(checker, {}, { createdBy: 2 })).rejects.toThrow('different person')
    await expect(verify(checker, {}, { createdBy: { id: 2 } })).rejects.toThrow('different person')
    await expect(verify(checker, { verified_by: 9, createdBy: 9 })).rejects.toThrow('different person')
  })
})

describe('PAYLOAD_SECRET', () => {
  it('needs 32 characters in production', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PHASE', '')
    for (const secret of ['', 'x'.repeat(31)]) {
      vi.stubEnv('PAYLOAD_SECRET', secret)
      expect(() => getPayloadSecret()).toThrow('32 characters')
    }
    vi.stubEnv('PAYLOAD_SECRET', 'x'.repeat(32))
    expect(getPayloadSecret()).toHaveLength(32)
  })

  it('may be missing while building', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('NEXT_PHASE', 'phase-production-build')
    vi.stubEnv('PAYLOAD_SECRET', '')
    expect(getPayloadSecret()).toBe('')
  })
})

describe('Seed script', () => {
  it('refuses to run in production or on Vercel', () => {
    vi.stubEnv('DATABASE_URI', 'postgres://u:p@localhost:5432/db')
    vi.stubEnv('VERCEL', '')
    vi.stubEnv('NODE_ENV', 'production')
    expect(() => assertSeedAllowed()).toThrow('production')
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('VERCEL', '1')
    expect(() => assertSeedAllowed()).toThrow('production')
  })

  it('refuses a hosted database and accepts a local one', () => {
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('VERCEL', '')
    vi.stubEnv('DATABASE_URI', 'postgres://u:p@ep-cool-name-pooler.neon.tech/db')
    expect(() => assertSeedAllowed()).toThrow('local database')
    vi.stubEnv('DATABASE_URI', 'postgres://u:p@localhost:5432/db')
    expect(() => assertSeedAllowed()).not.toThrow()
  })
})
