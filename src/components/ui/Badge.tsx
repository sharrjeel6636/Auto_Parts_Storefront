import React from 'react'

export type BadgeStatus = 'fits' | 'nofit' | 'confirm' | 'select_car'

export interface BadgeProps {
  status: BadgeStatus
  label?: string
  className?: string
}

export const Badge: React.FC<BadgeProps> = ({
  status,
  label,
  className = '',
}) => {
  const configs = {
    fits: {
      defaultLabel: 'Fits your car',
      styles: 'bg-emerald-50 text-status-fits border border-emerald-200',
    },
    nofit: {
      defaultLabel: 'Does not fit',
      styles: 'bg-red-50 text-status-nofit border border-red-200',
    },
    confirm: {
      defaultLabel: 'Confirm fit on WhatsApp',
      styles: 'bg-status-confirm-light text-status-confirm border border-amber-300',
    },
    select_car: {
      defaultLabel: 'Select your car',
      styles: 'bg-surface-paper text-text-secondary border border-line-default',
    },
  }

  const config = configs[status] || configs.select_car

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium select-none ${config.styles} ${className}`}
    >
      <span className="w-2 h-2 rounded-full bg-current inline-block" />
      <span>{label || config.defaultLabel}</span>
    </span>
  )
}
