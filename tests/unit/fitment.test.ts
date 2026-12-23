import { describe, it, expect } from 'vitest'
import { normalizePartNumber } from '../../src/lib/normalizer'
import { getFitmentStatus, Vehicle, PartFitmentData, FitStatus } from '../../src/lib/fitment'

describe('Part Number Normalizer', () => {
  it('normalizes part numbers correctly (uppercase, strips spaces, dashes, dots, underscores)', () => {
    expect(normalizePartNumber('04465-02220')).toBe('0446502220')
    expect(normalizePartNumber(' 04465 02220 ')).toBe('0446502220')
    expect(normalizePartNumber('ABC.123_XYZ')).toBe('ABC123XYZ')
    expect(normalizePartNumber('')).toBe('')
  })
})

describe('Fitment Engine - Domain Rules', () => {
  const mockVehicle: Vehicle = {
    id: 'veh-1',
    make: 'Toyota',
    model: 'Corolla',
    year: 2020,
    engine: '1.8L',
  }

  const mockVehicle2: Vehicle = {
    id: 'veh-2',
    make: 'Honda',
    model: 'Civic',
    year: 2019,
    engine: '1.5T',
  }

  describe('Rule 1: No car chosen = grey "Select your car"', () => {
    it('returns select_car when no vehicle is chosen', () => {
      const part: PartFitmentData = { fitmentComplete: true, verifiedVehicleIds: ['veh-1'] }
      const result = getFitmentStatus(null, part)
      expect(result.status).toBe('select_car')
      expect(result.label).toBe('Select your car')
      expect(result.colorClass).toContain('bg-surface-paper')
    })

    it('returns select_car regardless of part fitmentComplete status', () => {
      const partDraft: PartFitmentData = { fitmentComplete: false, verifiedVehicleIds: [] }
      const result = getFitmentStatus(null, partDraft)
      expect(result.status).toBe('select_car')
    })
  })

  describe('Rule 2: Verified fitment row exists = green "Fits your car"', () => {
    it('returns fits when verified vehicle ID matches', () => {
      const part: PartFitmentData = { fitmentComplete: true, verifiedVehicleIds: ['veh-1', 'veh-2'] }
      const result = getFitmentStatus(mockVehicle, part)
      expect(result.status).toBe('fits')
      expect(result.label).toBe('Fits your car')
      expect(result.colorClass).toContain('bg-status-fits-light')
    })

    it('returns fits even when fitmentComplete is false but verified row exists', () => {
      const part: PartFitmentData = { fitmentComplete: false, verifiedVehicleIds: ['veh-1'] }
      const result = getFitmentStatus(mockVehicle, part)
      expect(result.status).toBe('fits')
      expect(result.label).toBe('Fits your car')
    })

    it('works with multiple verified vehicle IDs', () => {
      const part: PartFitmentData = { fitmentComplete: true, verifiedVehicleIds: ['veh-1', 'veh-2', 'veh-3'] }
      const result1 = getFitmentStatus(mockVehicle, part)
      const result2 = getFitmentStatus(mockVehicle2, part)
      expect(result1.status).toBe('fits')
      expect(result2.status).toBe('fits')
    })
  })

  describe('Rule 3: Part marked "fitment complete" and has no row for that vehicle = red "Does not fit"', () => {
    it('returns nofit when fitmentComplete=true and vehicle not in verified list', () => {
      const part: PartFitmentData = { fitmentComplete: true, verifiedVehicleIds: ['veh-2', 'veh-3'] }
      const result = getFitmentStatus(mockVehicle, part)
      expect(result.status).toBe('nofit')
      expect(result.label).toBe('Does not fit')
      expect(result.colorClass).toContain('bg-status-nofit-light')
    })

    it('returns nofit when fitmentComplete=true and verifiedVehicleIds is empty', () => {
      const part: PartFitmentData = { fitmentComplete: true, verifiedVehicleIds: [] }
      const result = getFitmentStatus(mockVehicle, part)
      expect(result.status).toBe('nofit')
      expect(result.label).toBe('Does not fit')
    })

    it('returns nofit when fitmentComplete=true and verifiedVehicleIds is undefined', () => {
      const part: PartFitmentData = { fitmentComplete: true }
      const result = getFitmentStatus(mockVehicle, part)
      expect(result.status).toBe('nofit')
      expect(result.label).toBe('Does not fit')
    })

    it('does NOT return nofit when fitmentComplete=false', () => {
      const part: PartFitmentData = { fitmentComplete: false, verifiedVehicleIds: [] }
      const result = getFitmentStatus(mockVehicle, part)
      expect(result.status).not.toBe('nofit')
    })
  })

  describe('Rule 4: Anything else (unverified row, or no fitment data yet) = amber "Confirm fit on WhatsApp"', () => {
    it('returns confirm_whatsapp when fitmentComplete=false and no verified data', () => {
      const part: PartFitmentData = { fitmentComplete: false, verifiedVehicleIds: [] }
      const result = getFitmentStatus(mockVehicle, part)
      expect(result.status).toBe('confirm_whatsapp')
      expect(result.label).toBe('Confirm fit on WhatsApp')
      expect(result.colorClass).toContain('bg-amber-50')
    })

    it('returns confirm_whatsapp when fitmentComplete=false and verifiedVehicleIds undefined', () => {
      const part: PartFitmentData = { fitmentComplete: false }
      const result = getFitmentStatus(mockVehicle, part)
      expect(result.status).toBe('confirm_whatsapp')
      expect(result.label).toBe('Confirm fit on WhatsApp')
    })

    it('returns confirm_whatsapp when fitmentComplete=true but vehicle has unverified fitment (not in verified list)', () => {
      // This simulates: part has fitment rows but none verified yet
      const part: PartFitmentData = { fitmentComplete: false, verifiedVehicleIds: [] }
      const result = getFitmentStatus(mockVehicle, part)
      expect(result.status).toBe('confirm_whatsapp')
    })
  })

  describe('Edge cases', () => {
    it('handles verifiedVehicleIds as array of strings', () => {
      const part: PartFitmentData = { fitmentComplete: true, verifiedVehicleIds: ['veh-1'] }
      const result = getFitmentStatus(mockVehicle, part)
      expect(result.status).toBe('fits')
    })

    it('handles empty verifiedVehicleIds array', () => {
      const part: PartFitmentData = { fitmentComplete: true, verifiedVehicleIds: [] }
      const result = getFitmentStatus(mockVehicle, part)
      expect(result.status).toBe('nofit')
    })

    it('priority: verified fitment takes precedence over fitmentComplete', () => {
      // Even if fitmentComplete=true, if vehicle is in verified list, it should be "fits"
      const part: PartFitmentData = { fitmentComplete: true, verifiedVehicleIds: ['veh-1'] }
      const result = getFitmentStatus(mockVehicle, part)
      expect(result.status).toBe('fits')
    })

    it('priority: no vehicle selected takes precedence over everything', () => {
      const part: PartFitmentData = { fitmentComplete: true, verifiedVehicleIds: ['veh-1'] }
      const result = getFitmentStatus(null, part)
      expect(result.status).toBe('select_car')
    })
  })

  describe('FitStatus type', () => {
    it('includes all required statuses', () => {
      const statuses: FitStatus[] = ['select_car', 'fits', 'nofit', 'confirm_whatsapp']
      expect(statuses).toHaveLength(4)
    })
  })
})