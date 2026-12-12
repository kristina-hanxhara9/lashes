import Admin from './admin';

export const metadata = {
  title: 'Studio | Bonita Lashes',
  robots: { index: false, follow: false },
  manifest: '/studio.webmanifest',
  appleWebApp: { capable: true, title: 'Studio', statusBarStyle: 'default' },
};

export default function Page() {
  return <Admin />;
}
