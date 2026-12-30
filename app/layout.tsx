import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#0D0E10',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'DeskPad — Wireless Keyboard & Trackpad',
  description:
    'Turn your phone into a real-time wireless mechanical keyboard and touch trackpad for your PC using a 6-digit pairing code.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'DeskPad',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'DeskPad — Wireless Keyboard & Trackpad',
    description:
      'Turn your phone into a real-time wireless mechanical keyboard and touch trackpad for your PC using a 6-digit pairing code.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'DeskPad — Wireless Keyboard & Trackpad',
    description:
      'Turn your phone into a real-time wireless mechanical keyboard and touch trackpad for your PC using a 6-digit pairing code.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${plusJakartaSans.variable} ${jetbrainsMono.variable} dark`}>
      <body
        className="bg-[#0D0E10] text-[#F4F5F7] font-sans antialiased selection:bg-[#E85D2A]/30 selection:text-white overflow-x-hidden"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
