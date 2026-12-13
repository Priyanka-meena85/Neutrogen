import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { env } from '../lib/config/env.js';
import Providers from './providers.jsx';

// next/font self-hosts and inlines @font-face with font-display: swap automatically —
// replaces the old manual <link media="print"> + font-swap.js trick from the Vite app.
const inter = Inter({ subsets: ['latin'], weight: ['400', '600', '700'], variable: '--font-sans', display: 'swap' });
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-heading',
  display: 'swap',
});

export const metadata = {
  metadataBase: new URL(env.siteUrl),
  title: {
    default: 'NutraGen Agro Tech | Organic Moringa, Ashwagandha & Botanical Exports',
    template: '%s | NutraGen Agro Tech',
  },
  description:
    'Preserving Nature. Delivering Quality. From Farm to Wellness. USDA & EU Organic certified Indian manufacturer of Moringa Capsules, Moringa Leaf Powder, Ashwagandha Powder & Safed Musli Powder.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
    ],
    shortcut: '/icons/favicon.ico',
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    title: 'NutraGen',
    statusBarStyle: 'black-translucent',
  },
  openGraph: {
    type: 'website',
    siteName: 'NutraGen Agro Tech Private Limited',
    title: 'NutraGen Agro — Organic Moringa, Ashwagandha & Safed Musli Exporter',
    description:
      'Shade-dried organic botanicals, vegan Moringa capsules & dehydrated ingredients built for international nutraceutical brands and B2B distributors.',
    images: ['/images/nutragen-flyer.webp'],
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NutraGen Agro — Organic Moringa, Ashwagandha & Safed Musli Exporter',
    description:
      'USDA & EU Organic certified Indian botanicals with EtO-free steam sterilization and $99 5-SKU R&D Sample Kits.',
    images: ['/images/nutragen-flyer.webp'],
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0B3D2E',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`scroll-smooth ${inter.variable} ${jakarta.variable}`}>
      <body className="bg-cream text-charcoal antialiased selection:bg-harvest selection:text-white">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
