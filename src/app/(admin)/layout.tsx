import type { Metadata } from 'next';
import { Geist_Mono, Inter } from 'next/font/google';

import '../globals.css';

import { Toaster } from '@/components/ui/toast';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default: 'FSW Store Admin',
    template: '%s · FSW Store',
  },
  description: 'Painel administrativo da FSW Store',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-svh">
        {children}

        <Toaster />
      </body>
    </html>
  );
}
