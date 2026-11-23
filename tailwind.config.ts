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
          navy: '#14213D',
        },
        accent: {
          orange: '#F26B1D',
        },
        surface: {
          paper: '#F4F5F8',
          white: '#FFFFFF',
        },
        text: {
          secondary: '#5B6577',
        },
        line: {
          default: '#E2E5EC',
        },
        status: {
          fits: '#1B9A5B',
          nofit: '#D64545',
        },
        brand: {
          whatsapp: '#25D366',
        },
      },
      fontFamily: {
        barlow: ['"Barlow Condensed"', 'sans-serif'],
        sans: ['"DM Sans"', 'sans-serif'],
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
