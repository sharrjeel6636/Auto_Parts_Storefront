'use client'

import React from 'react'
import Link from 'next/link'
import { BottomNav } from '@/components/BottomNav'

export default function GaragePage() {
  const sampleVehicles = [
    { id: 'veh-1', make: 'Toyota', model: 'Corolla Altis', yearStart: 2018, yearEnd: 2023, engine: '1.8L VVTi' },
    { id: 'veh-2', make: 'Honda', model: 'Civic RS', yearStart: 2019, yearEnd: 2024, engine: '1.5L Turbo' },
    { id: 'veh-3', make: 'Suzuki', model: 'Alto', yearStart: 2019, yearEnd: 2024, engine: '660cc' },
    { id: 'veh-4', make: 'Toyota', model: 'Yaris', yearStart: 2020, yearEnd: 2024, engine: '1.3L' },
  ]

  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-ink-navy text-white p-4 flex items-center justify-between">
        <h1 className="font-barlow font-bold text-2xl tracking-wide">My Garage</h1>
        <Link href="/" className="text-xs text-accent-orange font-bold">Done</Link>
      </header>

      <main className="flex-1 p-4 flex flex-col gap-4 mb-16">
        <p className="text-xs text-text-secondary">
          Choose your vehicle to instantly verify part fitment across all products.
        </p>

        <div className="flex flex-col gap-3">
          {sampleVehicles.map((v) => (
            <div
              key={v.id}
              className="bg-surface-white border border-line-default rounded-card p-4 flex items-center justify-between shadow-sm hover:border-accent-orange transition-colors"
            >
              <div className="flex flex-col">
                <span className="font-barlow font-bold text-lg text-ink-navy">
                  {v.make} {v.model} ({v.yearStart}-{v.yearEnd})
                </span>
                <span className="text-xs text-text-secondary">{v.engine}</span>
              </div>
              <button
                onClick={() => {
                  alert(`Selected vehicle: ${v.make} ${v.model} (${v.engine})`)
                }}
                className="bg-accent-orange text-white text-xs font-sans font-medium px-4 py-2 rounded-field min-h-[44px] flex items-center justify-center hover:opacity-90"
              >
                Select
              </button>
            </div>
          ))}
        </div>
      </main>

      <BottomNav />
    </div>
  )
}
