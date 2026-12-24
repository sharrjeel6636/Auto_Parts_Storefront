'use client'

import React, { use } from 'react'
import Link from 'next/link'
import { StickyBar } from '@/components/StickyBar'
import { FitmentBadge } from '@/components/FitmentBadge'
import { useShop } from '@/components/ShopProvider'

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

  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-ink-navy text-white p-4 flex items-center justify-between">
        <h1 className="font-barlow font-bold text-2xl tracking-wide">Product Details</h1>
        <Link href="/search" className="text-xs text-accent-orange font-bold">Back</Link>
      </header>

      <main className="flex-1 p-4 flex flex-col gap-4 mb-24">
        {/* Product Image Placeholder */}
        <div className="w-full h-48 bg-surface-paper border border-line-default rounded-card flex items-center justify-center text-4xl shadow-sm">
          🔩
        </div>

        {/* Title & Part Number */}
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase text-accent-orange tracking-wider">{part.stockStatus}</span>
          <h2 className="font-barlow font-bold text-2xl text-ink-navy">{part.name}</h2>
          <p className="text-xs text-text-secondary">Part Number: <span className="font-bold text-ink-navy">{part.partNumber}</span></p>
        </div>

        {/* Fitment Status */}
        <div className="bg-surface-paper border border-line-default rounded-card p-4 flex flex-col gap-2">
          <span className="text-xs font-semibold text-text-secondary uppercase">Fitment Status</span>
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

        {/* Description */}
        <div className="flex flex-col gap-2">
          <h3 className="font-barlow font-bold text-lg text-ink-navy">Description</h3>
          <p className="text-xs text-text-secondary leading-relaxed">{part.description}</p>
        </div>
      </main>

      {/* Sticky Action Bar */}
      <StickyBar
        price={part.price}
        onAddToCart={() => alert('Added to cart!')}
        whatsappMessage={`Hello ${shop.name}, I want to inquire about "${part.name}" (Part No: ${part.partNumber}).`}
        primaryButtonLabel="Add to Cart"
      />
    </div>
  )
}
