import React from 'react'

export type BadgeStatus = 'fits' | 'nofit' | 'confirm' | 'select_car'

export interface BadgeProps {
  status: BadgeStatus
  label?: string
  className?: string
  showIcon?: boolean
}

export const Badge: React.FC<BadgeProps> = ({
  status,
  label,
  className = '',
  showIcon = true,
}) => {
  const configs = {
    fits: {
      defaultLabel: 'Fits your car',
      styles: 'bg-status-fits-light text-status-fits border border-status-fits',
      iconColor: 'bg-status-fits',
    },
    nofit: {
      defaultLabel: 'Does not fit',
      styles: 'bg-status-nofit-light text-status-nofit border border-status-nofit',
      iconColor: 'bg-status-nofit',
    },
    confirm: {
      defaultLabel: 'Confirm fit on WhatsApp',
      styles: 'bg-status-confirm-light text-status-confirm-dark border border-status-confirm',
      iconColor: 'bg-status-confirm',
    },
    select_car: {
      defaultLabel: 'Select your car',
      styles: 'bg-surface-paper text-text-secondary border border-line-default',
      iconColor: 'bg-text-secondary',
    },
  }

  const config = configs[status] || configs.select_car

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium select-none h-[22px] ${config.styles} ${className}`}
      role="status"
      aria-live="polite"
    >
      {showIcon && <span className={`w-2 h-2 rounded-full ${config.iconColor} inline-block flex-shrink-0`} />}
      <span>{label || config.defaultLabel}</span>
    </span>
  )
}

// Light background tokens (add to globals.css if missing)
// status-fits-light: #E8F8F0
// status-nofit-light: #FDECEC
