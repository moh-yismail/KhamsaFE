import type { Metadata } from 'next';
import { SessionProvider } from '@/lib/session';
import { Toaster } from '@/components/ui';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Khamsa — loyalty, without the plastic',
    template: '%s · Khamsa',
  },
  description:
    'A QR-based loyalty platform for local businesses and the people who love them. Earn points, unlock rewards, keep it simple.',
  icons: {
    icon: { url: '/assets/images/icon.png', type: 'image/png', sizes: '512x512' },
    apple: { url: '/assets/images/apple-icon.png', type: 'image/png', sizes: '180x180' },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>{children}</SessionProvider>
        <Toaster />
      </body>
    </html>
  );
}
