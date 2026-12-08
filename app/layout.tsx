import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://pescaderomusic.com'),
  title: 'Pescadero Music | Professional Wedding Sound & DJ',
  description: 'Professional live sound for weddings, receptions, and events across Utah. Every detail of your day deserves to sound as good as it looks.',
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  // Link previews in texts and social posts show the logo card
  openGraph: {
    siteName: 'Pescadero Music',
    title: 'Pescadero Music',
    description: 'Professional wedding DJ and live sound across Utah.',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Pescadero Music' }],
    type: 'website',
  },
  twitter: { card: 'summary_large_image', images: ['/og-image.png'] },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="https://use.typekit.net/qmr3yfz.css" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
