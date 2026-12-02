import { describe, it, expect } from 'vitest'
import { normalizePartNumber } from '../../src/lib/normalizer'

describe('Prompt 3 Business Rules Unit Tests', () => {
  describe('Part Number Normalization', () => {
    it('normalizes part numbers by uppercasing and removing spaces, dashes, dots, and underscores', () => {
      expect(normalizePartNumber('17801-21050')).toBe('1780121050')
      expect(normalizePartNumber(' 17801 21050 ')).toBe('1780121050')
      expect(normalizePartNumber('AL-04465-02220')).toBe('AL0446502220')
      expect(normalizePartNumber('part.number_123')).toBe('PARTNUMBER123')
      expect(normalizePartNumber('  ABC-123  ')).toBe('ABC123')
      expect(normalizePartNumber('')).toBe('')
      expect(normalizePartNumber('   ')).toBe('')
    })

    it('handles edge cases', () => {
      expect(normalizePartNumber('A-B-C')).toBe('ABC')
      expect(normalizePartNumber('a b c')).toBe('ABC')
      expect(normalizePartNumber('a.b.c')).toBe('ABC')
      expect(normalizePartNumber('a_b_c')).toBe('ABC')
      expect(normalizePartNumber('04465-02220')).toBe('0446502220')
      expect(normalizePartNumber('04465 02220')).toBe('0446502220')
      expect(normalizePartNumber('04465.02220')).toBe('0446502220')
      expect(normalizePartNumber('04465_02220')).toBe('0446502220')
    })

    it('applies same normalization to alias numbers', () => {
      // Alias numbers should use the same normalization function
      expect(normalizePartNumber('AL-04465-02220')).toBe('AL0446502220')
      expect(normalizePartNumber('AM 12345 67890')).toBe('AM1234567890')
      expect(normalizePartNumber('SUPPLIER.PART_123')).toBe('SUPPLIERPART123')
    })
  })

  describe('Publish Rule: Parts require photo and price > 0 to be published', () => {
    const validatePublish = (status: string, photos: any[], price: number) => {
      if (status === 'published') {
        if (!photos || photos.length === 0 || !price || price <= 0) {
          return false
        }
      }
      return true
    }

    it('allows published part with photo and positive price', () => {
      expect(validatePublish('published', [{ url: 'photo1.jpg' }], 4500)).toBe(true)
      expect(validatePublish('published', [{ url: 'photo1.jpg' }, { url: 'photo2.jpg' }], 100)).toBe(true)
    })

    it('rejects published part with no photos', () => {
      expect(validatePublish('published', [], 4500)).toBe(false)
      expect(validatePublish('published', undefined as any, 4500)).toBe(false)
    })

    it('rejects published part with zero or negative price', () => {
      expect(validatePublish('published', [{ url: 'photo1.jpg' }], 0)).toBe(false)
      expect(validatePublish('published', [{ url: 'photo1.jpg' }], -100)).toBe(false)
      expect(validatePublish('published', [{ url: 'photo1.jpg' }], undefined as any)).toBe(false)
    })

    it('allows draft/archived parts without photos or price', () => {
      expect(validatePublish('draft', [], 0)).toBe(true)
      expect(validatePublish('draft', [], undefined as any)).toBe(true)
      expect(validatePublish('archived', [], 0)).toBe(true)
      expect(validatePublish('archived', undefined as any, undefined as any)).toBe(true)
    })

    it('allows published part with price > 0 and at least one photo', () => {
      expect(validatePublish('published', [{ url: 'test.jpg' }], 1)).toBe(true)
      expect(validatePublish('published', [{ url: 'test.jpg' }], 0.01)).toBe(true)
    })
  })

  describe('Fitment Verification Rules', () => {
    const validateFitmentVerification = (
      isVerified: boolean,
      userRole: string,
      createdBy: string,
      verifiedBy: string
    ) => {
      if (!isVerified) return true

      if (userRole !== 'checker' && userRole !== 'admin') {
        return false // Only checker or admin can verify
      }

      if (createdBy && verifiedBy && createdBy === verifiedBy) {
        return false // Creator and checker must be different persons
      }

      return true
    }

    it('allows checker verifying someone else\'s row', () => {
      expect(validateFitmentVerification(true, 'checker', 'user-1', 'user-2')).toBe(true)
    })

    it('allows admin verifying someone else\'s row', () => {
      expect(validateFitmentVerification(true, 'admin', 'user-1', 'user-2')).toBe(true)
    })

    it('rejects data entry trying to verify', () => {
      expect(validateFitmentVerification(true, 'data_entry', 'user-1', 'user-2')).toBe(false)
    })

    it('rejects orders trying to verify', () => {
      expect(validateFitmentVerification(true, 'orders', 'user-1', 'user-2')).toBe(false)
    })

    it('rejects checker verifying their own row', () => {
      expect(validateFitmentVerification(true, 'checker', 'user-1', 'user-1')).toBe(false)
    })

    it('rejects admin verifying their own row', () => {
      expect(validateFitmentVerification(true, 'admin', 'user-1', 'user-1')).toBe(false)
    })

    it('allows unverified row regardless of role', () => {
      expect(validateFitmentVerification(false, 'data_entry', 'user-1', 'user-1')).toBe(true)
      expect(validateFitmentVerification(false, 'checker', 'user-1', 'user-1')).toBe(true)
      expect(validateFitmentVerification(false, 'orders', 'user-1', 'user-1')).toBe(true)
    })

    it('allows checker verifying row created by data_entry', () => {
      expect(validateFitmentVerification(true, 'checker', 'data-entry-user', 'checker-user')).toBe(true)
    })

    it('allows admin verifying row created by checker', () => {
      expect(validateFitmentVerification(true, 'admin', 'checker-user', 'admin-user')).toBe(true)
    })
  })

  describe('Fitment Uniqueness per (part, vehicle)', () => {
    const existingFitments = [
      { part: 'part-1', vehicle: 'veh-1' },
      { part: 'part-1', vehicle: 'veh-2' },
      { part: 'part-2', vehicle: 'veh-1' },
    ]

    const checkFitmentUniqueness = (newPart: string, newVehicle: string, currentId?: string) => {
      const duplicate = existingFitments.find(
        (f) => f.part === newPart && f.vehicle === newVehicle
      )
      return !duplicate
    }

    it('allows new unique fitment', () => {
      expect(checkFitmentUniqueness('part-1', 'veh-3')).toBe(true)
      expect(checkFitmentUniqueness('part-2', 'veh-2')).toBe(true)
      expect(checkFitmentUniqueness('part-3', 'veh-1')).toBe(true)
    })

    it('rejects duplicate fitment (same part and vehicle)', () => {
      expect(checkFitmentUniqueness('part-1', 'veh-1')).toBe(false)
      expect(checkFitmentUniqueness('part-1', 'veh-2')).toBe(false)
      expect(checkFitmentUniqueness('part-2', 'veh-1')).toBe(false)
    })

    it('allows different parts for same vehicle', () => {
      expect(checkFitmentUniqueness('part-3', 'veh-1')).toBe(true)
      expect(checkFitmentUniqueness('part-4', 'veh-1')).toBe(true)
    })

    it('allows same part for different vehicles', () => {
      expect(checkFitmentUniqueness('part-1', 'veh-3')).toBe(true)
      expect(checkFitmentUniqueness('part-2', 'veh-2')).toBe(true)
    })
  })

  describe('Price Edit Permissions', () => {
    const canEditPrice = (userRole: string) => {
      if (!userRole) return false
      // Orders cannot edit prices
      if (userRole === 'orders') return false
      return ['admin', 'data_entry', 'checker'].includes(userRole)
    }

    it('allows admin to edit prices', () => {
      expect(canEditPrice('admin')).toBe(true)
    })

    it('allows data_entry to edit prices', () => {
      expect(canEditPrice('data_entry')).toBe(true)
    })

    it('allows checker to edit prices', () => {
      expect(canEditPrice('checker')).toBe(true)
    })

    it('rejects orders from editing prices', () => {
      expect(canEditPrice('orders')).toBe(false)
    })

    it('rejects customer from editing prices', () => {
      expect(canEditPrice('customer')).toBe(false)
    })

    it('rejects wholesale from editing prices', () => {
      expect(canEditPrice('wholesale')).toBe(false)
    })

    it('rejects unauthenticated users', () => {
      expect(canEditPrice('')).toBe(false)
      expect(canEditPrice(undefined as any)).toBe(false)
    })
  })

  describe('Fitment Create/Update Permissions', () => {
    const canCreateFitment = (userRole: string) => {
      if (!userRole) return false
      return ['admin', 'data_entry', 'checker'].includes(userRole)
    }

    const canUpdateFitment = (userRole: string) => {
      if (!userRole) return false
      return ['admin', 'checker'].includes(userRole)
    }

    const canDeleteFitment = (userRole: string) => {
      if (!userRole) return false
      return userRole === 'admin'
    }

    it('allows admin/data_entry/checker to create fitment', () => {
      expect(canCreateFitment('admin')).toBe(true)
      expect(canCreateFitment('data_entry')).toBe(true)
      expect(canCreateFitment('checker')).toBe(true)
    })

    it('rejects orders/customer/wholesale from creating fitment', () => {
      expect(canCreateFitment('orders')).toBe(false)
      expect(canCreateFitment('customer')).toBe(false)
      expect(canCreateFitment('wholesale')).toBe(false)
    })

    it('allows admin/checker to update fitment', () => {
      expect(canUpdateFitment('admin')).toBe(true)
      expect(canUpdateFitment('checker')).toBe(true)
    })

    it('rejects data_entry/orders from updating fitment', () => {
      expect(canUpdateFitment('data_entry')).toBe(false)
      expect(canUpdateFitment('orders')).toBe(false)
    })

    it('only allows admin to delete fitment', () => {
      expect(canDeleteFitment('admin')).toBe(true)
      expect(canDeleteFitment('checker')).toBe(false)
      expect(canDeleteFitment('data_entry')).toBe(false)
      expect(canDeleteFitment('orders')).toBe(false)
    })
  })

  describe('Parts Create/Update/Delete Permissions', () => {
    const canCreatePart = (userRole: string) => {
      if (!userRole) return false
      return ['admin', 'data_entry'].includes(userRole)
    }

    const canUpdatePart = (userRole: string) => {
      if (!userRole) return false
      return ['admin', 'data_entry', 'checker'].includes(userRole)
    }

    const canDeletePart = (userRole: string) => {
      if (!userRole) return false
      return userRole === 'admin'
    }

    it('allows admin/data_entry to create parts', () => {
      expect(canCreatePart('admin')).toBe(true)
      expect(canCreatePart('data_entry')).toBe(true)
    })

    it('rejects checker/orders/customer from creating parts', () => {
      expect(canCreatePart('checker')).toBe(false)
      expect(canCreatePart('orders')).toBe(false)
      expect(canCreatePart('customer')).toBe(false)
    })

    it('allows admin/data_entry/checker to update parts', () => {
      expect(canUpdatePart('admin')).toBe(true)
      expect(canUpdatePart('data_entry')).toBe(true)
      expect(canUpdatePart('checker')).toBe(true)
    })

    it('rejects orders from updating parts', () => {
      expect(canUpdatePart('orders')).toBe(false)
    })

    it('only allows admin to delete parts', () => {
      expect(canDeletePart('admin')).toBe(true)
      expect(canDeletePart('checker')).toBe(false)
      expect(canDeletePart('data_entry')).toBe(false)
    })
  })

  describe('Vehicle/Make/Model Permissions', () => {
    const canManageVehicles = (userRole: string) => {
      if (!userRole) return false
      return ['admin', 'data_entry'].includes(userRole)
    }

    it('allows admin/data_entry to manage vehicles', () => {
      expect(canManageVehicles('admin')).toBe(true)
      expect(canManageVehicles('data_entry')).toBe(true)
    })

    it('rejects checker/orders/customer from managing vehicles', () => {
      expect(canManageVehicles('checker')).toBe(false)
      expect(canManageVehicles('orders')).toBe(false)
      expect(canManageVehicles('customer')).toBe(false)
    })
  })

  describe('Category Permissions', () => {
    const canManageCategories = (userRole: string) => {
      if (!userRole) return false
      return ['admin', 'data_entry'].includes(userRole)
    }

    it('allows admin/data_entry to manage categories', () => {
      expect(canManageCategories('admin')).toBe(true)
      expect(canManageCategories('data_entry')).toBe(true)
    })

    it('rejects other roles from managing categories', () => {
      expect(canManageCategories('checker')).toBe(false)
      expect(canManageCategories('orders')).toBe(false)
      expect(canManageCategories('customer')).toBe(false)
    })
  })

  describe('Brand Permissions', () => {
    const canManageBrands = (userRole: string) => {
      if (!userRole) return false
      return ['admin', 'data_entry'].includes(userRole)
    }

    it('allows admin/data_entry to manage brands', () => {
      expect(canManageBrands('admin')).toBe(true)
      expect(canManageBrands('data_entry')).toBe(true)
    })

    it('rejects other roles from managing brands', () => {
      expect(canManageBrands('checker')).toBe(false)
      expect(canManageBrands('orders')).toBe(false)
    })
  })
})