import type { Metadata } from 'next'
import { DM_Sans, Fraunces } from 'next/font/google'
import './globals.css'
import { THEME_INIT } from '@/lib/theme'

const sans = DM_Sans({ subsets: ['latin'], variable: '--font-sans' })
const display = Fraunces({ subsets: ['latin'], variable: '--font-display' })

export const metadata: Metadata = {
  title: 'Matcha Home',
  description: 'Flexible part-time home help',
  openGraph: {
    title: 'Matcha Home',
    description: 'Flexible part-time home help',
    images: ['/og-image.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Matcha Home',
    description: 'Flexible part-time home help',
    images: ['/og-image.jpg'],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className={`${sans.variable} ${display.variable}`}>{children}</body>
    </html>
  )
}
