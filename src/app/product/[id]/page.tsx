'use client'

import React, { use } from 'react'
import { StickyBar } from '@/components/StickyBar'
import { FitmentBadge } from '@/components/FitmentBadge'
import { useShop } from '@/components/ShopProvider'
import { WhatsAppButton } from '@/components/WhatsAppButton'
import { Button } from '@/components/ui/Button'
import { Header } from '@/components/ui/Header'
import { PageContainer } from '@/components/ui/PageContainer'
import { PriceTag } from '@/components/ui/PriceTag'
import en from '@/i18n/en.json'

export default function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const shop = useShop()
  const part = {
    id: id,
    name: 'Front Brake Pads Ceramic',
    partNumber: '04465-02220',
    price: 8500,
    compareAtPrice: 10000,
    description: 'High performance ceramic brake pads engineered for superior stopping power with minimal dust and noise. Manufactured to OEM specifications.',
    stockStatus: 'In Stock',
    isHeavyOrCostly: false,
    fitmentComplete: true,
  }

  const addToCart = () => alert('Added to cart!')
  const whatsappMessage = `Hello ${shop.name}, I want to inquire about "${part.name}" (Part No: ${part.partNumber}).`

  return (
    <div className="flex flex-col min-h-screen md:min-h-0">
      <Header tone="navy" title="Product Details" backHref="/search" backLabel="Back" />

      <main className="flex-1">
        <PageContainer className="p-4 md:py-6 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-rows-[auto_1fr]">
          {/* Product Image Placeholder */}
          <div className="w-full h-48 md:h-auto md:aspect-[4/3] bg-surface-paper md:bg-surface-white border border-line-default rounded-card flex items-center justify-center text-4xl md:text-6xl shadow-sm">
            🔩
          </div>

          {/* Info and, on desktop, the buy box: sticky beside the photo and the details */}
          <div className="flex flex-col gap-4 lg:sticky lg:top-6 lg:row-span-2 lg:self-start lg:rounded-card lg:border lg:border-line-default lg:bg-surface-white lg:p-6 lg:shadow-sm">
            {/* Title & Part Number */}
            <div className="flex flex-col gap-1">
              <span className="text-xs md:text-sm font-semibold uppercase text-accent-orange tracking-wider">{part.stockStatus}</span>
              <h2 className="font-barlow font-bold text-2xl md:text-3xl text-ink-navy">{part.name}</h2>
              <p className="text-xs md:text-sm text-text-secondary">Part Number: <span className="font-bold text-ink-navy">{part.partNumber}</span></p>
            </div>

            <PriceTag price={part.price} className="hidden lg:flex" />

            {/* Fitment Status */}
            <div className="bg-surface-paper md:bg-surface-white lg:bg-surface-paper border border-line-default rounded-card p-4 flex flex-col gap-2">
              <span className="text-xs md:text-sm font-semibold text-text-secondary uppercase">Fitment Status</span>
              <FitmentBadge
                fitResult={{
                  status: 'fits',
                  label: 'Fits your car',
                  colorClass: 'bg-status-fits-light text-status-fits border border-status-fits',
                }}
                partName={part.name}
                partNumber={part.partNumber}
              />
            </div>

            <div className="hidden lg:grid lg:grid-cols-2 lg:gap-3">
              <WhatsAppButton message={whatsappMessage} label="WhatsApp" className="h-12" />
              <Button onClick={addToCart}>Add to Cart</Button>
            </div>
          </div>

          {/* Description and delivery */}
          <div className="flex flex-col gap-4 md:col-span-2 md:gap-6 lg:col-span-1">
            <div className="flex flex-col gap-2">
              <h3 className="font-barlow font-bold text-lg md:text-xl text-ink-navy">Description</h3>
              <p className="text-xs md:text-sm text-text-secondary leading-relaxed">{part.description}</p>
            </div>
            <div className="hidden md:flex flex-col gap-2">
              <h3 className="font-barlow font-bold text-xl text-ink-navy">{en.delivery}</h3>
              <p className="text-sm text-text-secondary leading-relaxed">{en.deliveryText}</p>
            </div>
          </div>
        </PageContainer>
      </main>

      {/* Sticky Action Bar: phone and tablet */}
      <StickyBar
        price={part.price}
        onAddToCart={addToCart}
        whatsappMessage={whatsappMessage}
        primaryButtonLabel="Add to Cart"
      />
    </div>
  )
}
