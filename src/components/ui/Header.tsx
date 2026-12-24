'use client'

import React from 'react'
import Link from 'next/link'
import { useShop } from '@/components/ShopProvider'
import { PageContainer } from './PageContainer'

export interface HeaderProps {
  title?: string
  /** navy is the bar on the storefront pages, white the one from the design system. */
  tone?: 'white' | 'navy'
  showBack?: boolean
  onBack?: () => void
  backHref?: string
  backLabel?: string
  rightAction?: React.ReactNode
  className?: string
}

const tones = {
  white: { bar: 'sticky top-0 z-40 bg-surface-white border-b border-line-default h-14', title: 'text-xl tracking-wider text-ink-navy' },
  navy: { bar: 'bg-ink-navy text-white py-4', title: 'text-2xl tracking-wide' },
}

/** The page bar on phone. From md up the TopBar is the site header and this becomes the page title row. */
export const Header: React.FC<HeaderProps> = ({
  title,
  tone = 'white',
  showBack = false,
  onBack,
  backHref,
  backLabel,
  rightAction,
  className = '',
}) => {
  const shop = useShop()
  const styles = tones[tone]

  return (
    <header
      className={`${styles.bar} flex items-center md:static md:h-auto md:border-0 md:bg-transparent md:pb-0 md:pt-6 md:text-ink-navy ${className}`}
    >
      <PageContainer className="flex items-center justify-between px-4">
        <div className="flex items-center gap-3">
          {showBack && (
            <button
              type="button"
              onClick={onBack}
              className="w-10 h-10 md:w-11 md:h-11 rounded-full flex items-center justify-center text-ink-navy hover:bg-surface-paper focus:outline-none focus:ring-2 focus:ring-accent-orange"
              aria-label="Go back"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
          <h1 className={`font-barlow font-bold md:text-3xl ${styles.title}`}>{title ?? shop.name}</h1>
        </div>
        {backHref && (
          <Link href={backHref} className="text-xs text-accent-orange font-bold md:flex md:min-h-[44px] md:items-center md:-mr-3 md:px-3 md:text-sm">
            {backLabel}
          </Link>
        )}
        {rightAction && <div>{rightAction}</div>}
      </PageContainer>
    </header>
  )
}
