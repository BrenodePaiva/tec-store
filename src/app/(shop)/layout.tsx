import type { Metadata } from 'next';
import { Geist_Mono, Inter } from 'next/font/google';

import '../globals.css';
import { getCategories } from '@/app/_queries/catalog';
import Footer from '@/components/ui/footer';
import Header from '@/components/ui/header';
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
  title: 'FSW Store',
  description: 'Sua loja de periféricos e eletrônicos',
};

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const categories = await getCategories();

  return (
    <html lang="pt-BR" className={`${inter.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Header categories={categories} />
        <main className="flex-1">{children}</main>
        <Footer categories={categories} />
        <Toaster />
      </body>
    </html>
  );
}
