import './globals.css'
import type { Metadata } from 'next'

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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=DM+Sans:wght@400;500;700&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-surface-paper text-ink-navy font-sans antialiased min-h-screen flex justify-center">
        <div className="w-full max-w-[390px] bg-surface-white min-h-screen shadow-2xl relative pb-20 flex flex-col">
          {children}
        </div>
      </body>
    </html>
  )
}
