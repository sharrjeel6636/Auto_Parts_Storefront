import './globals.css'
import type { Metadata } from 'next'
import { Barlow_Condensed, DM_Sans } from 'next/font/google'

const barlow = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['700'],
  variable: '--font-barlow',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-sans',
})

export const metadata: Metadata = {
  title: 'H.M TRADERS - Online Auto Parts Store Pakistan',
  description: 'Genuine OEM & Aftermarket Auto Parts with Verified Fitment across Pakistan.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${barlow.variable} ${dmSans.variable}`}>
      <body className="bg-surface-paper text-ink-navy font-sans antialiased min-h-screen flex justify-center">
        <div className="w-full max-w-[390px] bg-surface-white min-h-screen shadow-2xl relative pb-20 flex flex-col">
          {children}
        </div>
      </body>
    </html>
  )
}
