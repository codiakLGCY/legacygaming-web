import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import localFont from 'next/font/local';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { siteConfig } from '@/lib/siteConfig';
import { getLiveSiteData } from '@/lib/content';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter'
});

const flamaCond = localFont({
  src: [
    { path: './fonts/FlamaCond-Medium.otf', weight: '500', style: 'normal' },
    { path: './fonts/FlamaCond-Bold.otf', weight: '700', style: 'normal' },
    { path: './fonts/FlamaCond-Black.otf', weight: '900', style: 'normal' }
  ],
  variable: '--font-flama',
  display: 'swap'
});

export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} — Reviews, Guides & Gaming Coverage`,
    template: `%s | ${siteConfig.name}`
  },
  description: siteConfig.tagline
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { games, articles } = await getLiveSiteData();

  return (
    <html lang="en" className={`dark ${inter.variable} ${flamaCond.variable}`}>
      <body className="flex min-h-screen flex-col font-sans text-lg-white antialiased">
        <Navbar games={games} articles={articles} />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
