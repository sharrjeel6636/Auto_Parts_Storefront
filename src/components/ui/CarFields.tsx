import React from 'react'
import Link from 'next/link'
import en from '@/i18n/en.json'

const fields = [en.carMake, en.carModel, en.carYear, en.carEngine]

/**
 * The Make, Model, Year and Engine fields in one row. Layout only: every field opens My Garage,
 * where a car is chosen today. Prompt 5 replaces these with working selects.
 */
export function CarFields({ buttonLabel = en.selectCar }: { buttonLabel?: string }) {
  return (
    <div className="flex flex-1 items-center gap-3">
      {fields.map((field) => (
        <Link
          key={field}
          href="/garage"
          aria-label={`${field}: ${en.selectCar}`}
          className="flex h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-field border border-line-default bg-surface-white px-4 text-sm text-text-secondary hover:border-accent-orange focus:outline-none focus:ring-2 focus:ring-accent-orange"
        >
          <span className="truncate">{field}</span>
          <svg className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </Link>
      ))}
      <Link
        href="/garage"
        className="flex h-11 shrink-0 items-center justify-center rounded-field bg-accent-orange px-6 text-sm font-medium text-white hover:opacity-90"
      >
        {buttonLabel}
      </Link>
    </div>
  )
}
