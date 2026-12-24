'use client'

import React from 'react'
import { FitResult } from '../lib/fitment'
import { useShop } from './ShopProvider'
import { WhatsAppButton } from './WhatsAppButton'

interface FitmentBadgeProps {
  fitResult: FitResult
  partName?: string
  partNumber?: string
}

export function FitmentBadge({ fitResult, partName, partNumber }: FitmentBadgeProps) {
  const shop = useShop()

  return (
    <div className="flex flex-col gap-2">
      <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs md:text-sm font-sans font-medium w-fit ${fitResult.colorClass}`}>
        <span className="w-2 h-2 rounded-full bg-current"></span>
        <span>{fitResult.label}</span>
      </div>

      {fitResult.status === 'confirm_whatsapp' && (
        <WhatsAppButton
          message={`Hello ${shop.name}, I want to confirm if part "${partName || 'Unknown'}" (Part No: ${partNumber || 'N/A'}) fits my selected vehicle.`}
          label="Confirm fit on WhatsApp"
          className="text-xs md:text-sm py-1.5 px-3"
        />
      )}
    </div>
  )
}
