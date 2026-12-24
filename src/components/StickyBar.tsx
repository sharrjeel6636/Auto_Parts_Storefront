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
    <div data-sticky-bar className="fixed bottom-0 left-0 right-0 bg-surface-white border-t border-line-default p-4 md:px-6 shadow-lg z-50 flex items-center justify-between gap-3 lg:hidden">
      {price !== undefined && (
        <div className="flex flex-col">
          <span className="text-xs md:text-sm text-text-secondary">Price</span>
          <span className="font-barlow font-bold text-xl text-ink-navy">Rs. {price.toLocaleString()}</span>
        </div>
      )}

      <div className="flex items-center gap-2 flex-1 justify-end">
        <WhatsAppButton message={whatsappMessage ?? `Hello ${shop.name}, I want to inquire about this part.`} label="WhatsApp" className="px-3 py-2 text-xs md:text-sm" />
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
