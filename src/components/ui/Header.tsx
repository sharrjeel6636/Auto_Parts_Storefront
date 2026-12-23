'use client'

import React from 'react'
import { useShop } from '@/components/ShopProvider'

export interface HeaderProps {
  title?: string
  showBack?: boolean
  onBack?: () => void
  rightAction?: React.ReactNode
  className?: string
}

export const Header: React.FC<HeaderProps> = ({
  title,
  showBack = false,
  onBack,
  rightAction,
  className = '',
}) => {
  const shop = useShop()

  return (
    <header className={`sticky top-0 z-40 bg-surface-white border-b border-line-default px-4 h-14 flex items-center justify-between ${className}`}>
      <div className="flex items-center gap-3">
        {showBack && (
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-full flex items-center justify-center text-ink-navy hover:bg-surface-paper focus:outline-none focus:ring-2 focus:ring-accent-orange"
            aria-label="Go back"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        )}
        <h1 className="font-barlow text-xl font-bold tracking-wider text-ink-navy">
          {title ?? shop.name}
        </h1>
      </div>
      {rightAction && <div>{rightAction}</div>}
    </header>
  )
}
