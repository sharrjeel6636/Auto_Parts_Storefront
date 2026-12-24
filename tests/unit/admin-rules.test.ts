import { describe, expect, it, vi } from 'vitest'
import { Brands } from '../../src/collections/Brands'
import { FitmentRelations } from '../../src/collections/FitmentRelations'
import { slugify } from '../../src/lib/slug'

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
