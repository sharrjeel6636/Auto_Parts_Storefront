import React from 'react'

export interface ChipProps {
  label: string
  selected?: boolean
  onClick?: () => void
  className?: string
}

export const Chip: React.FC<ChipProps> = ({
  label,
  selected = false,
  onClick,
  className = '',
}) => {
  return (
    <button
      type="button"
      tabIndex={0}
      onClick={onClick}
      className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 select-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-accent-orange focus:ring-offset-2 ${
        selected
          ? 'bg-accent-orange text-white shadow-sm'
          : 'bg-surface-paper text-text-secondary border border-line-default hover:bg-surface-white hover:text-ink-navy'
      } ${className}`}
    >
      {label}
    </button>
  )
}
