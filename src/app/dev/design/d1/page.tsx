'use client'

import React from 'react'
import { notFound } from 'next/navigation'
import { Frame1Fits } from '@/components/design/d1/Frame1Fits'
import { Frame2DoesNotFit } from '@/components/design/d1/Frame2DoesNotFit'
import { Frame3ConfirmFit } from '@/components/design/d1/Frame3ConfirmFit'
import { Frame4SelectCar } from '@/components/design/d1/Frame4SelectCar'
import { Frame5SelectCarSheet } from '@/components/design/d1/Frame5SelectCarSheet'
import { Frame6ChangeCarSheet } from '@/components/design/d1/Frame6ChangeCarSheet'
import { Frame7CardStates } from '@/components/design/d1/Frame7CardStates'

const frames = [
  { name: 'Product / Fits', component: Frame1Fits },
  { name: 'Product / Does not fit', component: Frame2DoesNotFit },
  { name: 'Product / Confirm fit', component: Frame3ConfirmFit },
  { name: 'Product / Select your car', component: Frame4SelectCar },
  { name: 'Sheet / Select your car', component: Frame5SelectCarSheet },
  { name: 'Sheet / Change car', component: Frame6ChangeCarSheet },
  { name: 'Parts list / Card states', component: Frame7CardStates },
] as const

export default function D1PreviewPage() {
  if (process.env.NODE_ENV === 'production') {
    notFound()
  }

  return (
    <div className="bg-surface-paper min-h-screen py-8 px-4">
      <div className="max-w-[3200px] mx-auto">
        <h1 className="font-barlow text-2xl font-bold uppercase tracking-wide text-ink-navy mb-6 text-center">
          D1 Fit States Preview
        </h1>
        <div className="flex flex-row gap-8 overflow-x-auto pb-8 px-4 snap-x">
          {frames.map(({ name, component: Frame }, index) => (
            <div key={index} className="flex flex-col items-center shrink-0 snap-start w-[390px]">
              <div className="w-full bg-surface-white rounded-card shadow-lg overflow-hidden">
                <Frame />
              </div>
              <p className="text-xs text-text-secondary mt-2 text-center max-w-[390px] font-mono">
                {name}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}