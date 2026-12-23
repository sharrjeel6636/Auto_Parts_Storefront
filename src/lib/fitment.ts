export type FitStatus = 'select_car' | 'fits' | 'nofit' | 'confirm_whatsapp'

export interface FitResult {
  status: FitStatus
  label: string
  colorClass: string
}

export interface Vehicle {
  id: string
  make: string
  model: string
  year: number
  engine: string
}

export interface PartFitmentData {
  fitmentComplete: boolean
  // List of vehicle IDs or relation objects where fitment is verified
  verifiedVehicleIds?: string[]
}

/**
 * Computes fitment status based on domain rules:
 * 1. No car chosen = grey "Select your car"
 * 2. Verified fitment row exists = green "Fits your car"
 * 3. Part marked "fitment complete" and has no row for that vehicle = red "Does not fit"
 * 4. Anything else (unverified row, or no fitment data yet) = amber "Confirm fit on WhatsApp"
 */
export function getFitmentStatus(
  selectedVehicle: Vehicle | null,
  part: PartFitmentData
): FitResult {
  if (!selectedVehicle) {
    return {
      status: 'select_car',
      label: 'Select your car',
      colorClass: 'bg-surface-paper text-text-secondary border border-line-default',
    }
  }

  const isVerified = part.verifiedVehicleIds?.includes(selectedVehicle.id)

  if (isVerified) {
    return {
      status: 'fits',
      label: 'Fits your car',
      colorClass: 'bg-status-fits-light text-status-fits border border-status-fits',
    }
  }

  if (part.fitmentComplete) {
    return {
      status: 'nofit',
      label: 'Does not fit',
      colorClass: 'bg-status-nofit-light text-status-nofit border border-status-nofit',
    }
  }

  return {
    status: 'confirm_whatsapp',
    label: 'Confirm fit on WhatsApp',
    colorClass: 'bg-amber-50 text-amber-700 border border-amber-300',
  }
}
