import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#FAF6F0',
};

export const metadata: Metadata = {
  title: 'VAISHN — Premium Indian Jewellery',
  description: 'Premium, skin-friendly, anti-allergic Indian jewellery. Earrings, bracelets, rings, watches, chains & gold-plated curations.',
  icons: { icon: '/logo.jpg' },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'VAISHN',
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased selection:bg-gold selection:text-white">
        {children}
      </body>
    </html>
  );
}
