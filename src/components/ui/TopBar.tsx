'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useShop } from '@/components/ShopProvider'
import en from '@/i18n/en.json'
import { PageContainer } from './PageContainer'
import { YourCarBar } from './YourCarBar'

const links = [
  { href: '/', label: en.navHome },
  { href: '/categories', label: en.navCategories },
  { href: '/garage', label: en.navGarage },
  { href: '/admin', label: en.navAccount },
]

export interface TopBarProps {
  cartCount?: number
  vehicleName?: string
  /** Home has its own car selector, so the slim bar is left out there. */
  showCarBar?: boolean
}

function NavLinks({ className }: { className: string }) {
  const pathname = usePathname()

  return (
    <nav aria-label={en.mainNavigation} className={className}>
      {links.map(({ href, label }) => {
        const isActive = pathname === href
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? 'page' : undefined}
            className={`flex min-h-[44px] items-center whitespace-nowrap px-3 text-sm font-medium hover:text-accent-orange ${
              isActive ? 'text-accent-orange' : 'text-white'
            }`}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}

/** Site navigation from md up. On phone the page Header and BottomNav take its place. */
export function TopBar({ cartCount = 0, vehicleName, showCarBar = true }: TopBarProps) {
  const shop = useShop()

  return (
    <div className="hidden md:block">
      <div className="bg-ink-navy text-white">
        <PageContainer className="flex items-center gap-4 pt-3 lg:gap-6 lg:py-3">
          <Link href="/" className="flex min-h-[44px] shrink-0 items-center font-barlow text-2xl font-bold tracking-wide">
            {shop.name}
          </Link>
          <form action="/search" method="GET" role="search" className="flex min-w-0 flex-1">
            <input
              type="search"
              name="q"
              aria-label={en.searchPlaceholder}
              placeholder={en.searchPlaceholder}
              className="h-11 w-full min-w-0 rounded-l-field bg-surface-white px-4 text-sm text-ink-navy placeholder:text-text-secondary focus:outline-none focus:ring-2 focus:ring-inset focus:ring-accent-orange"
            />
            <button type="submit" className="h-11 shrink-0 rounded-r-field bg-accent-orange px-5 text-sm font-medium text-white hover:opacity-90">
              {en.search}
            </button>
          </form>
          <NavLinks className="hidden lg:flex" />
          <Link
            href="/cart"
            aria-label={`${en.navCart} (${cartCount})`}
            className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:text-accent-orange"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 3h2l2.4 12.2a1 1 0 001 .8h8.9a1 1 0 001-.8L20 7H6M9 20.5h.01M17 20.5h.01"
              />
            </svg>
            {cartCount > 0 && (
              <span className="absolute right-0 top-0 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-orange px-1 text-sm font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>
        </PageContainer>
        <PageContainer className="lg:hidden">
          <NavLinks className="-mx-3 flex" />
        </PageContainer>
      </div>
      {showCarBar && (
        <div className="hidden border-b border-line-default bg-surface-white lg:block">
          <PageContainer className="py-2">
            <YourCarBar vehicleName={vehicleName} />
          </PageContainer>
        </div>
      )}
    </div>
  )
}
