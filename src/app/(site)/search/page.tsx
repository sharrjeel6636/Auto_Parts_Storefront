import React from 'react'
import Link from 'next/link'
import { BottomNav } from '@/components/BottomNav'
import { FitmentBadge } from '@/components/FitmentBadge'

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>
}) {
  const { q, category } = await searchParams
  const query = q || category || ''

  const sampleParts = [
    {
      id: 'part-1',
      name: 'Front Brake Pads Ceramic',
      partNumber: '04465-02220',
      price: 8500,
      fitmentComplete: true,
      verifiedVehicleIds: ['veh-1'],
    },
    {
      id: 'part-2',
      name: 'Oil Filter OEM',
      partNumber: '90915-YZZE1',
      price: 1800,
      fitmentComplete: true,
      verifiedVehicleIds: ['veh-1', 'veh-2', 'veh-4'],
    },
    {
      id: 'part-3',
      name: 'Heavy Duty Clutch Kit',
      partNumber: '31210-0K050',
      price: 35000,
      fitmentComplete: false,
      verifiedVehicleIds: [],
    },
  ]

  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-ink-navy text-white p-4 flex items-center justify-between">
        <h1 className="font-barlow font-bold text-2xl tracking-wide">Parts Search</h1>
        <Link href="/" className="text-xs text-accent-orange font-bold">Back</Link>
      </header>

      <main className="flex-1 p-4 flex flex-col gap-4 mb-16">
        <div className="text-xs text-text-secondary">
          Showing results for: <span className="font-bold text-ink-navy">&quot;{query || 'All Parts'}&quot;</span>
        </div>

        <div className="flex flex-col gap-3">
          {sampleParts.map((part) => (
            <div
              key={part.id}
              className="bg-surface-white border border-line-default rounded-card p-4 flex flex-col gap-3 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <Link href={`/product/${part.id}`} className="font-barlow font-bold text-lg text-ink-navy hover:text-accent-orange">
                    {part.name}
                  </Link>
                  <p className="text-xs text-text-secondary">Part No: {part.partNumber}</p>
                </div>
                <span className="font-barlow font-bold text-lg text-accent-orange">
                  Rs. {part.price.toLocaleString()}
                </span>
              </div>

              {/* Fitment Status Badge */}
              <FitmentBadge
                fitResult={{
                  status: 'confirm_whatsapp',
                  label: 'Confirm fit on WhatsApp',
                  colorClass: 'bg-amber-50 text-amber-700 border border-amber-300',
                }}
                partName={part.name}
                partNumber={part.partNumber}
              />

              <div className="flex items-center gap-2 pt-2 border-t border-line-default">
                <Link
                  href={`/product/${part.id}`}
                  className="flex-1 bg-surface-paper text-ink-navy text-center text-xs font-sans font-medium py-2 rounded-field border border-line-default hover:bg-line-default transition-colors min-h-[44px] flex items-center justify-center"
                >
                  View Details
                </Link>
                <Link
                  href={`/checkout?part=${part.id}`}
                  className="flex-1 bg-accent-orange text-white text-center text-xs font-sans font-medium py-2 rounded-field hover:opacity-95 transition-opacity min-h-[44px] flex items-center justify-center"
                >
                  Buy Now
                </Link>
              </div>
            </div>
          ))}
        </div>
      </main>

      <BottomNav />
    </div>
  )
}
