import React, { useState } from 'react'
import { ProductFrame } from './ProductFrame'
import { Banner } from '@/components/ui/Banner'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Button } from '@/components/ui/Button'

const savedCars = [
  {
    id: '1',
    name: 'Toyota Corolla 2018 . 1.6L',
    nickname: 'Daily car',
    isActive: true,
  },
  {
    id: '2',
    name: 'Honda Civic 2017 . 1.8L',
    nickname: 'Papa\'s car',
    isActive: false,
  },
]

export const Frame6ChangeCarSheet: React.FC = () => {
  const [sheetOpen, setSheetOpen] = useState(true)

  return (
    <div className="relative w-[390px] bg-surface-white min-h-screen flex flex-col">
      <ProductFrame
        fitBanner={
          <Banner
            status="fits"
            title="Fits your Toyota Corolla 2018 . 1.6L"
          />
        }
      />
      <BottomSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Your cars"
        className="max-h-[90vh]"
      >
        <div className="flex flex-col gap-3 pb-8">
          {savedCars.map((car) => (
            <button
              key={car.id}
              type="button"
              className="w-full bg-surface-white border border-line-default rounded-card p-4 flex items-center justify-between text-left transition-all hover:bg-surface-paper focus:outline-none focus:ring-2 focus:ring-accent-orange"
            >
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-sm text-ink-navy">{car.name}</span>
                  {car.isActive && (
                    <span className="flex items-center gap-1 text-xs font-medium text-accent-orange px-2 py-0.5 bg-accent-orange/10 rounded-full">
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
                      Active
                    </span>
                  )}
                </div>
                <span className="text-xs text-text-secondary">{car.nickname}</span>
              </div>
              <Button
                variant="secondary"
                className="h-8 px-3 text-xs"
                onClick={(e) => { e.stopPropagation(); }}
              >
                Select
              </Button>
            </button>
          ))}
          <div className="pt-2 text-center">
            <button
              type="button"
              className="text-accent-orange font-medium text-sm hover:underline"
              onClick={() => {}}
            >
              Add another car
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  )
}