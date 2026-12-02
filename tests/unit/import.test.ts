import { describe, it, expect, vi, beforeEach } from 'vitest'
import { validatePartsCSV, validateFitmentCSV, importFitment } from '../../src/lib/import'

describe('CSV Import Validation', () => {
  const mockPayload = {
    find: vi.fn(),
  } as any

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('validatePartsCSV', () => {
    it('reports missing required columns', async () => {
      const csv = 'sku,part_number,title\nSKU-1,PN-1,Title 1'
      const result = await validatePartsCSV(csv, mockPayload)
      expect(result.valid).toBe(0)
      expect(result.errors[0].reason).toContain('Missing required column')
    })

    it('reports duplicate SKUs in file', async () => {
      const csv = 'sku,part_number,title,category,brand,price_pkr,stock\nSKU-1,PN-1,T1,cat1,brand1,100,10\nSKU-1,PN-2,T2,cat1,brand1,200,20'
      mockPayload.find.mockResolvedValue({ totalDocs: 1, docs: [{ id: '1' }] })
      const result = await validatePartsCSV(csv, mockPayload)
      expect(result.invalid).toBe(1)
      expect(result.errors[0].reason).toBe('Duplicate SKU in file')
    })

    it('reports non-numeric price and stock', async () => {
      const csv = 'sku,part_number,title,category,brand,price_pkr,stock\nSKU-1,PN-1,T1,cat1,brand1,abc,def'
      mockPayload.find.mockResolvedValue({ totalDocs: 1, docs: [{ id: '1' }] })
      const result = await validatePartsCSV(csv, mockPayload)
      expect(result.invalid).toBe(1)
      expect(result.errors.some(e => e.column === 'price_pkr')).toBe(true)
      expect(result.errors.some(e => e.column === 'stock')).toBe(true)
    })

    it('reports unknown category and brand', async () => {
      const csv = 'sku,part_number,title,category,brand,price_pkr,stock\nSKU-1,PN-1,T1,unknown-cat,unknown-brand,100,10'
      mockPayload.find.mockResolvedValue({ totalDocs: 0, docs: [] })
      const result = await validatePartsCSV(csv, mockPayload)
      expect(result.invalid).toBe(1)
      expect(result.errors.some(e => e.column === 'category')).toBe(true)
      expect(result.errors.some(e => e.column === 'brand')).toBe(true)
    })

    it('validates correct rows', async () => {
      const csv = 'sku,part_number,title,category,brand,price_pkr,stock\nSKU-1,PN-1,T1,cat1,brand1,100,10'
      mockPayload.find.mockResolvedValue({ totalDocs: 1, docs: [{ id: '1' }] })
      const result = await validatePartsCSV(csv, mockPayload)
      expect(result.valid).toBe(1)
      expect(result.invalid).toBe(0)
    })
  })

  describe('validateFitmentCSV', () => {
    it('reports unknown vehicle components', async () => {
      const csv = 'part_number,make,model,year_from,year_to,engine,position,verified\nPN-1,Toyota,Unknown,2014,2019,1.6L,Front,yes'
      
      // Mock make found, but model not found
      mockPayload.find.mockImplementation((args: any) => {
        if (args.collection === 'vehicle_makes') return { totalDocs: 1, docs: [{ id: 'make-1' }] }
        if (args.collection === 'vehicle_models') return { totalDocs: 0, docs: [] }
        if (args.collection === 'parts') return { totalDocs: 1, docs: [{ id: 'part-1' }] }
        return { totalDocs: 0, docs: [] }
      })

      const result = await validateFitmentCSV(csv, mockPayload)
      expect(result.invalid).toBe(1)
      expect(result.errors.some(e => e.column === 'model')).toBe(true)
    })

    it('reports unknown part number', async () => {
      const csv = 'part_number,make,model,year_from,year_to,engine,position,verified\nUNKNOWN,Toyota,Corolla,2014,2019,1.6L,Front,yes'
      
      mockPayload.find.mockImplementation((args: any) => {
        if (args.collection === 'parts') return { totalDocs: 0, docs: [] }
        return { totalDocs: 1, docs: [{ id: 'some-id' }] }
      })

      const result = await validateFitmentCSV(csv, mockPayload)
      expect(result.invalid).toBe(1)
      expect(result.errors.some(e => e.column === 'part_number')).toBe(true)
    })
  })

  describe('importFitment Verification Logic', () => {
    it('sets verified=true only if user is checker/admin and column says yes', async () => {
      const csv = 'part_number,make,model,year_from,year_to,engine,position,verified\nPN-1,Toyota,Corolla,2014,2019,1.6L,Front,yes'
      
      const mockUser = { id: 'user-1', role: 'checker' }
      mockPayload.find.mockImplementation((args: any) => {
        return { totalDocs: 1, docs: [{ id: 'some-id' }] }
      })
      mockPayload.create = vi.fn().mockResolvedValue({ id: 'new-id' })
      mockPayload.update = vi.fn().mockResolvedValue({ id: 'updated-id' })

      await importFitment(csv, mockPayload, mockUser)
      
      expect(mockPayload.update).toHaveBeenCalledWith(expect.objectContaining({
        data: expect.objectContaining({
          verified: true,
          verified_by: 'user-1',
        })
      }))
    })

    it('sets verified=false if user is not checker/admin even if column says yes', async () => {
      const csv = 'part_number,make,model,year_from,year_to,engine,position,verified\nPN-1,Toyota,Corolla,2014,2019,1.6L,Front,yes'
      
      const mockUser = { id: 'user-1', role: 'data_entry' }
      mockPayload.find.mockImplementation((args: any) => {
        return { totalDocs: 1, docs: [{ id: 'some-id' }] }
      })
      mockPayload.create = vi.fn().mockResolvedValue({ id: 'new-id' })

      await importFitment(csv, mockPayload, mockUser)
      
      expect(mockPayload.update).toHaveBeenCalledWith(expect.objectContaining({
        data: expect.objectContaining({
          verified: false,
        })
      }))
      expect(mockPayload.update).not.toHaveBeenCalledWith(expect.objectContaining({
        data: expect.objectContaining({
          verified_by: 'user-1',
        })
      }))
    })
  })
})
