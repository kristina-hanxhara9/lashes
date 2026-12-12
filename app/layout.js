import './globals.css';

export const metadata = {
  title: 'Bonita Lashes | Book your lashes',
  description: 'Book lash extensions in Harrow, London (HA1) with Bonita Lashes, a qualified eyelash technician. Out of hours appointments available. Hybrid, light volume, angel, wispy, anime and Russian volume sets, infills and removals.',
  manifest: '/site.webmanifest',
  icons: { icon: '/icon-192.png', apple: '/icon-180.png' },
  appleWebApp: { capable: true, title: 'Bonita Lashes', statusBarStyle: 'default' },
};

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#5c1734' };

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
