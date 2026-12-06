import React from 'react'
import { Badge, BadgeStatus } from './Badge'
import { Button } from './Button'
import { PriceTag } from './PriceTag'

export interface PartCardProps {
  status: BadgeStatus
  image?: string
  title: string
  origin?: string
  condition?: string
  price: number
  stock?: string
  onAction?: () => void
  actionLabel?: string
  className?: string
}

const defaultActionLabels: Record<BadgeStatus, string> = {
  fits: 'Add',
  nofit: '',
  confirm: 'Ask',
  select_car: 'Choose car',
}

const defaultActionVariants: Record<BadgeStatus, 'primary' | 'secondary' | 'whatsapp'> = {
  fits: 'primary',
  nofit: 'primary',
  confirm: 'whatsapp',
  select_car: 'secondary',
}

export const PartCard: React.FC<PartCardProps> = ({
  status,
  image,
  title,
  origin,
  condition,
  price,
  stock,
  onAction,
  actionLabel,
  className = '',
}) => {
  const isNoFit = status === 'nofit'
  const isSelectCar = status === 'select_car'

  const label = actionLabel || defaultActionLabels[status]

  return (
    <article
      className={`flex gap-3 p-3 bg-surface-white rounded-card border border-line-default shadow-sm transition-all ${
        isNoFit ? 'opacity-60' : ''
      } ${className}`}
      style={isNoFit ? { opacity: 0.6 } : undefined}
    >
      <div className="relative w-24 h-24 flex-shrink-0 rounded-lg bg-surface-paper overflow-hidden">
        {image ? (
          <img src={image} alt={title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-3xl">🔧</div>
        )}
        <Badge status={status} className="absolute top-2 left-2" showIcon />
      </div>
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <h4 className="font-barlow text-base font-bold text-ink-navy truncate">{title}</h4>
          {(origin || condition) && (
            <p className="text-xs text-text-secondary mt-0.5 truncate">
              {origin ? `${origin} . ` : ''}{condition || ''}
            </p>
          )}
        </div>
        <div className="flex items-baseline justify-between gap-2 mt-2">
          <PriceTag price={price} />
          {stock && (
            <span className="text-xs font-medium text-status-fits flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-status-fits" />
              {stock}
            </span>
          )}
        </div>
      </div>
      {label && !isSelectCar && (
        <Button
          variant={defaultActionVariants[status]}
          onClick={onAction}
          className="h-8 w-20 text-xs flex-shrink-0"
        >
          {label}
        </Button>
      )}
      {isSelectCar && label && (
        <span className="text-xs text-accent-orange font-medium self-center pr-1">
          {label}
        </span>
      )}
    </article>
  )
}