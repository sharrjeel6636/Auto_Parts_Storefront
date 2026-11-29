import React from 'react'

export interface BottomNavProps {
  activeTab?: string
  onChangeTab?: (tab: string) => void
  className?: string
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab = 'home',
  onChangeTab,
  className = '',
}) => {
  const tabs = [
    { id: 'home', label: 'Home', icon: '🏠' },
    { id: 'categories', label: 'Categories', icon: '📦' },
    { id: 'garage', label: 'My Garage', icon: '🚗' },
    { id: 'cart', label: 'Cart', icon: '🛒' },
    { id: 'account', label: 'Account', icon: '👤' },
  ]

  return (
    <nav className={`fixed bottom-0 left-0 right-0 max-w-[390px] mx-auto bg-surface-white border-t border-line-default h-16 flex items-center justify-around z-40 px-2 ${className}`}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab?.(tab.id)}
            className={`flex flex-col items-center justify-center flex-1 h-full py-1 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-accent-orange ${
              isActive ? 'text-accent-orange' : 'text-text-secondary hover:text-ink-navy'
            }`}
          >
            <span className="text-lg leading-none mb-1">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
