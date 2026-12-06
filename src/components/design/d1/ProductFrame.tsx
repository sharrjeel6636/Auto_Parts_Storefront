import React from 'react'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { PriceTag } from '@/components/ui/PriceTag'
import { StockLabel } from '@/components/ui/StockLabel'
import { Button } from '@/components/ui/Button'
import { PartCard } from '@/components/ui/PartCard'

export interface ProductFrameProps {
  fitBanner: React.ReactNode
  stickyBarLeft?: React.ReactNode
  stickyBarRight?: React.ReactNode
  extraContent?: React.ReactNode
  className?: string
}

export const ProductFrame: React.FC<ProductFrameProps> = ({
  fitBanner,
  stickyBarLeft,
  stickyBarRight,
  extraContent,
  className = '',
}) => {
  return (
    <div className={`w-[390px] bg-surface-white min-h-screen flex flex-col ${className}`}>
      {/* Header - 99px high, navy */}
      <header className="bg-ink-navy text-white h-[99px] flex items-center justify-between px-4 relative">
        <button
          type="button"
          className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-accent-orange"
          aria-label="Go back"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="font-barlow text-xl font-bold tracking-wider absolute left-1/2 -translate-x-1/2">
          Brake Pads
        </h1>
        <div className="flex items-center gap-2">
          <span className="relative">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-accent-orange text-white text-xs font-bold rounded-full flex items-center justify-center">2</span>
          </span>
        </div>
      </header>

      {/* Photo area - 260px high */}
      <div className="w-full h-[260px] bg-surface-paper relative">
        <div className="w-full h-full flex items-center justify-center">
          {/* Simple brake pad illustration */}
          <svg viewBox="0 0 200 120" className="w-[200px] h-[120px] text-text-secondary/50">
            {/* Backing plate */}
            <rect x="20" y="20" width="160" height="80" rx="8" fill="#CBD5E0" />
            {/* Friction material */}
            <rect x="30" y="30" width="140" height="60" rx="4" fill="#718096" />
            {/* Slots */}
            <rect x="55" y="35" width="10" height="50" rx="2" fill="#4A5568" />
            <rect x="135" y="35" width="10" height="50" rx="2" fill="#4A5568" />
            {/* Chamfers */}
            <path d="M30 30 L40 30 L30 40 Z" fill="#4A5568" />
            <path d="M170 30 L160 30 L170 40 Z" fill="#4A5568" />
            <path d="M30 90 L40 90 L30 80 Z" fill="#4A5568" />
            <path d="M170 90 L160 90 L170 80 Z" fill="#4A5568" />
          </svg>
        </div>
        {/* Photo dots */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
          <span className="w-6 h-1.5 bg-accent-orange rounded-full" />
          <span className="w-1.5 h-1.5 bg-white/50 rounded-full" />
          <span className="w-1.5 h-1.5 bg-white/50 rounded-full" />
          <span className="w-1.5 h-1.5 bg-white/50 rounded-full" />
          <span className="w-1.5 h-1.5 bg-white/50 rounded-full" />
        </div>
      </div>

      {/* Fit Banner - changes per frame */}
      <div className="px-4 pb-2">{fitBanner}</div>

      {/* Product Info */}
      <div className="px-4 pb-4 flex flex-col gap-4">
        {/* Title & Part Number */}
        <div className="flex flex-col gap-1">
          <h2 className="font-barlow text-[28px] font-bold text-ink-navy">Front Brake Pad Set</h2>
          <p className="text-xs text-text-secondary">
            Part no. BP-1620-F . 3 cross-reference numbers
          </p>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-2">
          <Chip label="Japan imported" />
          <Chip label="New" />
          <Chip label="6-month warranty" />
        </div>

        {/* Price row */}
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <PriceTag price={6800} size="lg" />
            <p className="text-xs text-text-secondary">Price per set of 4 pads</p>
          </div>
          <div className="text-right">
            <StockLabel status="in_stock" label="In stock . 12 left" />
          </div>
        </div>

        {/* Same part, other brands */}
        <Card>
          <h3 className="font-barlow text-lg font-bold uppercase tracking-wide text-ink-navy mb-3">
            Same part, other brands
          </h3>
          <div className="flex gap-3 overflow-x-auto pb-2">
            <PartCard
              status="fits"
              title="Local . Economy"
              origin="Local"
              condition="Economy"
              price={2900}
              stock="In stock"
            />
            <PartCard
              status="fits"
              title="Taiwan . Standard"
              origin="Taiwan"
              condition="Standard"
              price={4300}
              stock="In stock"
            />
          </div>
        </Card>

        {/* Details */}
        <Card>
          <h3 className="font-barlow text-lg font-bold uppercase tracking-wide text-ink-navy mb-3">
            Details
          </h3>
          <div className="space-y-2">
            {[
              { label: 'Position', value: 'Front axle' },
              { label: 'Pieces per set', value: '4 pads' },
              { label: 'Material', value: 'Ceramic' },
              { label: 'Warranty', value: '6 months' },
              { label: 'Wrong fit?', value: 'Free exchange' },
            ].map((item, i) => (
              <div key={i} className="flex justify-between py-2 border-t border-line-default">
                <span className="text-sm text-text-secondary">{item.label}</span>
                <span className="text-sm font-medium text-ink-navy">{item.value}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Delivery */}
        <Card variant="paper">
          <div className="flex flex-col gap-1">
            <p className="font-medium text-sm text-ink-navy">Delivery in 2-4 days</p>
            <p className="text-xs text-text-secondary">
              Cash on delivery available. Track by SMS.
            </p>
          </div>
        </Card>

        {extraContent}
      </div>

      {/* Sticky Action Bar - 89px high */}
      <div className="fixed bottom-0 left-0 right-0 max-w-[390px] mx-auto z-30">
        <div className="bg-surface-white border-t border-line-default px-4 py-3.5 flex items-center justify-between gap-4 h-[89px] shadow-lg">
          {stickyBarLeft || (
            <Button
              variant="whatsapp"
              className="flex-1 h-12"
              onClick={() => window.open('https://wa.me/923001234567', '_blank')}
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
              </svg>
              WhatsApp
            </Button>
          )}
          {stickyBarRight || (
            <Button variant="primary" className="flex-1 h-12">
              Add to cart
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}