import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          navy: 'var(--color-ink-navy, #14213D)',
        },
        accent: {
          orange: 'var(--color-accent-orange, #F26B1D)',
        },
        surface: {
          paper: 'var(--color-surface-paper, #F4F5F8)',
          white: 'var(--color-surface-white, #FFFFFF)',
        },
        text: {
          secondary: 'var(--color-text-secondary, #5B6577)',
        },
        line: {
          default: 'var(--color-line-default, #E2E5EC)',
        },
        status: {
          fits: 'var(--color-status-fits, #1B9A5B)',
          nofit: 'var(--color-status-nofit, #D64545)',
          confirm: 'var(--color-status-confirm, #D97706)',
          'confirm-dark': 'var(--color-status-confirm-dark, #B45309)',
          'confirm-light': 'var(--color-status-confirm-light, #FFFBEB)',
          'fits-light': 'var(--color-status-fits-light, #E8F8F0)',
          'nofit-light': 'var(--color-status-nofit-light, #FDECEC)',
        },
        brand: {
          whatsapp: 'var(--color-brand-whatsapp, #25D366)',
        },
      },
      fontFamily: {
        barlow: ['var(--font-barlow)', 'sans-serif'],
        sans: ['var(--font-sans)', 'sans-serif'],
      },
      borderRadius: {
        'card': '16px',
        'field': '12px',
      },
    },
  },
  plugins: [],
}

export default config
