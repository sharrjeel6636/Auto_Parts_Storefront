import { describe, it, expect } from 'vitest'
import { normalizePartNumber } from '../../src/lib/normalizer'
import { getFitmentStatus, Vehicle, PartFitmentData } from '../../src/lib/fitment'

describe('Part Number Normalizer', () => {
  it('normalizes part numbers correctly (uppercase, strips spaces, dashes, dots, underscores)', () => {
    expect(normalizePartNumber('04465-02220')).toBe('0446502220')
    expect(normalizePartNumber(' 04465 02220 ')).toBe('0446502220')
    expect(normalizePartNumber('ABC.123_XYZ')).toBe('ABC123XYZ')
    expect(normalizePartNumber('')).toBe('')
  })
})

describe('Fitment Engine', () => {
  const mockVehicle: Vehicle = {
    id: 'veh-1',
    make: 'Toyota',
    model: 'Corolla',
    year: 2020,
    engine: '1.8L',
  }

  it('returns "Select your car" when no vehicle is chosen', () => {
    const part: PartFitmentData = { fitmentComplete: true, verifiedVehicleIds: ['veh-1'] }
    const result = getFitmentStatus(null, part)
    expect(result.status).toBe('select_car')
    expect(result.label).toBe('Select your car')
  })

  it('returns "Fits your car" when a verified fitment row exists', () => {
    const part: PartFitmentData = { fitmentComplete: true, verifiedVehicleIds: ['veh-1', 'veh-2'] }
    const result = getFitmentStatus(mockVehicle, part)
    expect(result.status).toBe('fits')
    expect(result.label).toBe('Fits your car')
  })

  it('returns "Does not fit" when part is fitment complete and no verified row exists', () => {
    const part: PartFitmentData = { fitmentComplete: true, verifiedVehicleIds: ['veh-2', 'veh-3'] }
    const result = getFitmentStatus(mockVehicle, part)
    expect(result.status).toBe('nofit')
    expect(result.label).toBe('Does not fit')
  })

  it('returns "Confirm fit on WhatsApp" when unverified or no fitment data yet', () => {
    const partUnverified: PartFitmentData = { fitmentComplete: false, verifiedVehicleIds: [] }
    const result1 = getFitmentStatus(mockVehicle, partUnverified)
    expect(result1.status).toBe('confirm_whatsapp')
    expect(result1.label).toBe('Confirm fit on WhatsApp')

    const partNoData: PartFitmentData = { fitmentComplete: false }
    const result2 = getFitmentStatus(mockVehicle, partNoData)
    expect(result2.status).toBe('confirm_whatsapp')
  })
})
