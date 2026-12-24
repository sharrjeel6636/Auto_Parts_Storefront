import React from 'react'
import Link from 'next/link'
import en from '@/i18n/en.json'
import { CarFields } from './CarFields'

export interface YourCarBarProps {
  vehicleName?: string
  onChangeVehicle?: () => void
  className?: string
}

/** A tappable card up to lg; from lg a slim row with the four car fields, or the saved car. */
export const YourCarBar: React.FC<YourCarBarProps> = ({
  vehicleName = 'Select your car',
  onChangeVehicle,
  className = '',
}) => {
  const isSelected = vehicleName !== 'Select your car'

  return (
    <>
      <button
        type="button"
        onClick={onChangeVehicle}
        className={`w-full bg-surface-paper border border-line-default rounded-card px-4 py-3 lg:hidden flex items-center justify-between text-left transition-all hover:bg-surface-white focus:outline-none focus:ring-2 focus:ring-accent-orange ${className}`}
      >
        <div className="flex items-center gap-3">
          <span className="text-xl">🚗</span>
          <div>
            <span className="text-xs md:text-sm text-text-secondary block">Your Vehicle</span>
            <span className={`font-medium text-sm ${isSelected ? 'text-ink-navy font-semibold' : 'text-text-secondary'}`}>
              {vehicleName}
            </span>
          </div>
        </div>
        <span className="text-xs md:text-sm text-accent-orange font-medium">Change ›</span>
      </button>
      <div className={`hidden lg:flex items-center gap-4 text-sm ${className}`}>
        <span className="font-bold text-ink-navy">{en.yourCar}</span>
        {isSelected ? (
          <>
            <span className="text-ink-navy">{vehicleName}</span>
            {onChangeVehicle ? (
              <button type="button" onClick={onChangeVehicle} className="min-h-[44px] px-3 font-bold text-accent-orange hover:underline">
                {en.changeCar}
              </button>
            ) : (
              <Link href="/garage" className="flex min-h-[44px] items-center px-3 font-bold text-accent-orange hover:underline">
                {en.changeCar}
              </Link>
            )}
          </>
        ) : (
          <CarFields />
        )}
      </div>
    </>
  )
}
