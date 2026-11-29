import React from 'react'

export interface YourCarBarProps {
  vehicleName?: string
  onChangeVehicle?: () => void
  className?: string
}

export const YourCarBar: React.FC<YourCarBarProps> = ({
  vehicleName = 'Select your car',
  onChangeVehicle,
  className = '',
}) => {
  const isSelected = vehicleName !== 'Select your car'

  return (
    <button
      type="button"
      onClick={onChangeVehicle}
      className={`w-full bg-surface-paper border border-line-default rounded-card px-4 py-3 flex items-center justify-between text-left transition-all hover:bg-surface-white focus:outline-none focus:ring-2 focus:ring-accent-orange ${className}`}
    >
      <div className="flex items-center gap-3">
        <span className="text-xl">🚗</span>
        <div>
          <span className="text-xs text-text-secondary block">Your Vehicle</span>
          <span className={`font-medium text-sm ${isSelected ? 'text-ink-navy font-semibold' : 'text-text-secondary'}`}>
            {vehicleName}
          </span>
        </div>
      </div>
      <span className="text-xs text-accent-orange font-medium">Change ›</span>
    </button>
  )
}
