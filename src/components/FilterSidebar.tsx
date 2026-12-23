import React from 'react'
import Link from 'next/link'
import en from '@/i18n/en.json'
import { homeCategories } from '@/lib/categories'

export interface FilterSidebarProps {
  query?: string
  category?: string
  minPrice?: string
  maxPrice?: string
}

const inputStyles =
  'h-11 w-full min-w-0 rounded-field border border-line-default bg-surface-white px-3 text-sm focus:outline-none focus:border-accent-orange'

/** Desktop filters. The state lives in the page address, so lists can be shared and Back works. */
export function FilterSidebar({ query, category, minPrice, maxPrice }: FilterSidebarProps) {
  return (
    <aside aria-label={en.filters} className="hidden self-start rounded-card border border-line-default bg-surface-white p-4 shadow-sm lg:block">
      <h2 className="font-barlow text-xl font-bold text-ink-navy">{en.filters}</h2>

      <h3 className="mt-4 text-sm font-bold text-ink-navy">{en.navCategories}</h3>
      <ul>
        {homeCategories.map((name) => (
          <li key={name}>
            <Link
              href={`/search?category=${encodeURIComponent(name)}`}
              aria-current={name === category ? 'true' : undefined}
              className={`flex min-h-[44px] items-center text-sm hover:text-accent-orange ${
                name === category ? 'font-bold text-accent-orange' : 'text-text-secondary'
              }`}
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>

      <form action="/search" method="GET" className="mt-4 flex flex-col gap-3 border-t border-line-default pt-4">
        {query && <input type="hidden" name="q" value={query} />}
        {category && <input type="hidden" name="category" value={category} />}
        <h3 className="text-sm font-bold text-ink-navy">{en.filterPrice}</h3>
        <div className="grid grid-cols-2 gap-2">
          <input type="number" min={0} name="minPrice" defaultValue={minPrice} placeholder={en.filterMin} aria-label={`${en.filterPrice}: ${en.filterMin}`} className={inputStyles} />
          <input type="number" min={0} name="maxPrice" defaultValue={maxPrice} placeholder={en.filterMax} aria-label={`${en.filterPrice}: ${en.filterMax}`} className={inputStyles} />
        </div>
        <button type="submit" className="min-h-[44px] rounded-field bg-accent-orange text-sm font-medium text-white hover:opacity-90">
          {en.filterApply}
        </button>
      </form>
    </aside>
  )
}
