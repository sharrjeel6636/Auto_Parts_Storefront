import React from 'react'
import Link from 'next/link'
import { FitmentBadge } from '@/components/FitmentBadge'
import { FitResult } from '@/lib/fitment'

export interface PartCardProps {
  id: string
  name: string
  partNumber: string
  price: number
  fitResult: FitResult
}

export function PartCard({ id, name, partNumber, price, fitResult }: PartCardProps) {
  return (
    <div className="h-full bg-surface-white border border-line-default rounded-card p-4 flex flex-col gap-3 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link href={`/product/${id}`} className="font-barlow font-bold text-lg text-ink-navy hover:text-accent-orange md:text-xl">
            {name}
          </Link>
          <p className="text-xs text-text-secondary md:text-sm">Part No: {partNumber}</p>
        </div>
        <span className="shrink-0 font-barlow font-bold text-lg text-accent-orange md:text-xl">
          Rs. {price.toLocaleString()}
        </span>
      </div>

      <FitmentBadge fitResult={fitResult} partName={name} partNumber={partNumber} />

      <div className="mt-auto flex items-center gap-2 pt-2 border-t border-line-default">
        <Link
          href={`/product/${id}`}
          className="flex-1 bg-surface-paper text-ink-navy text-center text-xs md:text-sm font-sans font-medium py-2 rounded-field border border-line-default hover:bg-line-default transition-colors min-h-[44px] flex items-center justify-center"
        >
          View Details
        </Link>
        <Link
          href={`/checkout?part=${id}`}
          className="flex-1 bg-accent-orange text-white text-center text-xs md:text-sm font-sans font-medium py-2 rounded-field hover:opacity-95 transition-opacity min-h-[44px] flex items-center justify-center"
        >
          Buy Now
        </Link>
      </div>
    </div>
  )
}
