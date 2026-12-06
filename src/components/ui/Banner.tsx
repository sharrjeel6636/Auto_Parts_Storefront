import React from 'react'
import { BadgeStatus } from './Badge'
import { Button } from './Button'

export interface BannerProps {
  status: BadgeStatus
  title?: string
  description?: string
  actionButton?: {
    label: string
    onClick: () => void
    variant?: 'outline' | 'primary'
  }
  className?: string
}

export const Banner: React.FC<BannerProps> = ({
  status,
  title,
  description,
  actionButton,
  className = '',
}) => {
  const configs = {
    fits: {
      defaultTitle: 'Fits your car',
      defaultDesc: 'Verified fitment for your selected vehicle.',
      styles: 'bg-status-fits-light text-status-fits border border-status-fits',
      titleColor: 'text-status-fits',
      descColor: 'text-status-fits/80',
    },
    nofit: {
      defaultTitle: 'Does not fit',
      defaultDesc: 'This part is incompatible with your selected vehicle.',
      styles: 'bg-status-nofit-light text-status-nofit border border-status-nofit',
      titleColor: 'text-status-nofit',
      descColor: 'text-status-nofit/80',
    },
    confirm: {
      defaultTitle: 'Confirm fit on WhatsApp',
      defaultDesc: 'Fitment unverified. Click to chat with our expert.',
      styles: 'bg-status-confirm-light text-status-confirm-dark border border-status-confirm',
      titleColor: 'text-status-confirm-dark',
      descColor: 'text-status-confirm-dark/80',
    },
    select_car: {
      defaultTitle: 'Select your car to check fit',
      defaultDesc: '',
      styles: 'bg-surface-paper text-text-secondary border border-line-default',
      titleColor: 'text-text-secondary',
      descColor: 'text-text-secondary/80',
    },
  }

  const config = configs[status] || configs.select_car

  return (
    <div
      className={`w-full h-[46px] rounded-card border flex items-center gap-3 px-4 ${config.styles} ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <h4 className={`font-barlow text-sm font-bold uppercase tracking-wide ${config.titleColor} truncate`}>
          {title || config.defaultTitle}
        </h4>
        {description || config.defaultDesc ? (
          <p className={`text-xs mt-0.5 truncate ${config.descColor}`}>
            {description || config.defaultDesc}
          </p>
        ) : null}
      </div>
      {actionButton && (
        <Button
          variant={actionButton.variant === 'primary' ? 'primary' : 'secondary'}
          onClick={actionButton.onClick}
          className="h-8 px-3 text-xs flex-shrink-0"
        >
          {actionButton.label}
        </Button>
      )}
    </div>
  )
}
