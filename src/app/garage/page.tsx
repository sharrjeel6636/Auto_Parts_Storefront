'use client'

import React from 'react'
import { BottomNav } from '@/components/BottomNav'
import { Header } from '@/components/ui/Header'
import { PageContainer } from '@/components/ui/PageContainer'

export default function GaragePage() {
  const sampleVehicles = [
    { id: 'veh-1', make: 'Toyota', model: 'Corolla Altis', yearStart: 2018, yearEnd: 2023, engine: '1.8L VVTi' },
    { id: 'veh-2', make: 'Honda', model: 'Civic RS', yearStart: 2019, yearEnd: 2024, engine: '1.5L Turbo' },
    { id: 'veh-3', make: 'Suzuki', model: 'Alto', yearStart: 2019, yearEnd: 2024, engine: '660cc' },
    { id: 'veh-4', make: 'Toyota', model: 'Yaris', yearStart: 2020, yearEnd: 2024, engine: '1.3L' },
  ]

  return (
    <div className="flex flex-col min-h-screen md:min-h-0">
      <Header tone="navy" title="My Garage" backHref="/" backLabel="Done" />

      <main className="flex-1">
        <PageContainer className="p-4 md:py-6 flex flex-col gap-4">
          <p className="text-xs md:text-sm text-text-secondary">
            Choose your vehicle to instantly verify part fitment across all products.
          </p>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3">
            {sampleVehicles.map((v) => (
              <div
                key={v.id}
                className="bg-surface-white border border-line-default rounded-card p-4 flex items-center justify-between shadow-sm hover:border-accent-orange transition-colors"
              >
                <div className="flex flex-col">
                  <span className="font-barlow font-bold text-lg text-ink-navy">
                    {v.make} {v.model} ({v.yearStart}-{v.yearEnd})
                  </span>
                  <span className="text-xs md:text-sm text-text-secondary">{v.engine}</span>
                </div>
                <button
                  onClick={() => {
                    alert(`Selected vehicle: ${v.make} ${v.model} (${v.engine})`)
                  }}
                  className="bg-accent-orange text-white text-xs md:text-sm font-sans font-medium px-4 py-2 rounded-field min-h-[44px] flex items-center justify-center hover:opacity-90"
                >
                  Select
                </button>
              </div>
            ))}
          </div>
        </PageContainer>
      </main>

      <BottomNav />
    </div>
  )
}
