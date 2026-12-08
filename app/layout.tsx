import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Cormorant_Garamond, DM_Sans } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
})

export const metadata: Metadata = {
  title: {
    default: 'Aamyadam Embroidery | Free-motion machine embroidery from the Maldives',
    template: '%s | Aamyadam Embroidery',
  },
  description:
    'Learn free-motion embroidery on the sewing machine you already own. Courses, free tutorials and embroidered work by Amila "Aamy" Adam, Maldives.',
  applicationName: 'Aamyadam Embroidery',
  icons: {
    icon: [{ url: '/aamyadam-icon-32x32.png', type: 'image/png', sizes: '32x32' }],
    shortcut: '/aamyadam-icon-32x32.png',
    apple: [{ url: '/aamyadam-apple-icon.png', type: 'image/png', sizes: '180x180' }],
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#245b5b',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${dmSans.variable} bg-background`}>
      <body className="font-sans antialiased">
        {children}
        <Toaster position="bottom-center" />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
