import React from 'react'
import { BadgeStatus } from './Badge'

export interface BannerProps {
  status: BadgeStatus
  title?: string
  description?: string
  className?: string
}

export const Banner: React.FC<BannerProps> = ({
  status,
  title,
  description,
  className = '',
}) => {
  const configs = {
    fits: {
      defaultTitle: 'Fits your car',
      defaultDesc: 'Verified fitment for your selected vehicle.',
      styles: 'bg-emerald-50 text-status-fits border-emerald-200',
    },
    nofit: {
      defaultTitle: 'Does not fit',
      defaultDesc: 'This part is incompatible with your selected vehicle.',
      styles: 'bg-red-50 text-status-nofit border-red-200',
    },
    confirm: {
      defaultTitle: 'Confirm fit on WhatsApp',
      defaultDesc: 'Fitment unverified. Click to chat with our expert.',
      styles: 'bg-status-confirm-light text-status-confirm border-amber-300',
    },
    select_car: {
      defaultTitle: 'Select your car',
      defaultDesc: 'Select your vehicle to check compatibility.',
      styles: 'bg-surface-paper text-text-secondary border-line-default',
    },
  }

  const config = configs[status] || configs.select_car

  return (
    <div
      className={`p-4 rounded-card border flex items-start gap-3 ${config.styles} ${className}`}
    >
      <div className="flex-1">
        <h4 className="font-barlow text-lg font-bold uppercase tracking-wide">
          {title || config.defaultTitle}
        </h4>
        <p className="text-sm mt-0.5 opacity-90">
          {description || config.defaultDesc}
        </p>
      </div>
    </div>
  )
}
