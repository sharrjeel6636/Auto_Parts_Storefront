'use client'

import React from 'react'
import { useShop } from './ShopProvider'
import { WhatsAppButton } from './WhatsAppButton'

interface StickyBarProps {
  price?: number
  onAddToCart?: () => void
  whatsappMessage?: string
  primaryButtonLabel?: string
}

export function StickyBar({
  price,
  onAddToCart,
  whatsappMessage,
  primaryButtonLabel = 'Add to Cart',
}: StickyBarProps) {
  const shop = useShop()

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-surface-white border-t border-line-default p-4 shadow-lg z-50 max-w-[390px] mx-auto flex items-center justify-between gap-3">
      {price !== undefined && (
        <div className="flex flex-col">
          <span className="text-xs text-text-secondary">Price</span>
          <span className="font-barlow font-bold text-xl text-ink-navy">Rs. {price.toLocaleString()}</span>
        </div>
      )}

      <div className="flex items-center gap-2 flex-1 justify-end">
        <WhatsAppButton message={whatsappMessage ?? `Hello ${shop.name}, I want to inquire about this part.`} label="WhatsApp" className="px-3 py-2 text-xs" />
        {onAddToCart && (
          <button
            onClick={onAddToCart}
            className="bg-accent-orange text-white font-sans font-medium px-4 py-2.5 rounded-field hover:opacity-90 transition-opacity min-h-[44px]"
          >
            {primaryButtonLabel}
          </button>
        )}
      </div>
    </div>
  )
}
