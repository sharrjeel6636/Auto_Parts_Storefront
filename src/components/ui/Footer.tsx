'use client'

import React from 'react'
import Link from 'next/link'
import { useShop } from '@/components/ShopProvider'
import en from '@/i18n/en.json'
import { PageContainer } from './PageContainer'

// The pages themselves arrive with Prompt 23 at /info/[slug].
const links = [
  { href: '/info/returns', label: en.footerReturn },
  { href: '/info/warranty', label: en.footerWarranty },
  { href: '/info/shipping', label: en.footerShipping },
  { href: '/info/privacy', label: en.footerPrivacy },
  { href: '/info/terms', label: en.footerTerms },
]

export function Footer() {
  const shop = useShop()

  return (
    <footer className="bg-ink-navy text-sm text-white">
      <PageContainer className="flex flex-col gap-4 px-4 py-6 md:flex-row md:items-center md:justify-between md:gap-8 md:py-8">
        <div>
          <p className="font-barlow text-2xl font-bold tracking-wide">{shop.name}</p>
          {shop.city && <p>{shop.city}</p>}
          <a
            href={`https://wa.me/${shop.whatsappNumber.replace(/[^0-9]/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] items-center hover:underline"
          >
            WhatsApp: {shop.whatsappNumber}
          </a>
        </div>
        <nav aria-label={en.footerNavigation} className="grid grid-cols-2 gap-x-6 md:flex md:flex-wrap md:justify-end">
          {links.map(({ href, label }) => (
            // No prefetch: these pages do not exist yet.
            <Link key={href} href={href} prefetch={false} className="flex min-h-[44px] items-center hover:underline">
              {label}
            </Link>
          ))}
        </nav>
      </PageContainer>
    </footer>
  )
}
