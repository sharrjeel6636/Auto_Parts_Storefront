import { describe, expect, it, vi } from 'vitest'
import { FitmentRelations } from '../../src/collections/FitmentRelations'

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
