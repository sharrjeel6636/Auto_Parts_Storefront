import React from 'react'

export interface BottomSheetProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  className?: string
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  isOpen,
  onClose,
  title,
  children,
  className = '',
}) => {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-6 bg-black/50 backdrop-blur-sm animate-fadeIn">
      <div
        className={`w-full md:max-w-lg bg-surface-white rounded-t-[24px] md:rounded-card p-6 shadow-2xl flex flex-col max-h-[85vh] overflow-y-auto animate-slideUp ${className}`}
      >
        <div className="w-12 h-1.5 bg-line-default rounded-full mx-auto mb-4 md:hidden" />
        <div className="flex items-center justify-between mb-4">
          {title && (
            <h3 className="font-barlow text-xl font-bold uppercase tracking-wide text-ink-navy">
              {title}
            </h3>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 md:w-11 md:h-11 rounded-full bg-surface-paper flex items-center justify-center text-text-secondary hover:text-ink-navy focus:outline-none focus:ring-2 focus:ring-accent-orange ml-auto"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  )
}
