import type { Metadata, Viewport } from 'next';
import { Eczar, Rozha_One, Hind, Noto_Serif_Kannada, Noto_Sans_Kannada } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { VerifyBanner } from '@/components/VerifyBanner';
import { getCurrentUser } from '@/lib/server-api';

const eczar = Eczar({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-eczar',
  display: 'swap',
});
const rozha = Rozha_One({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-rozha',
  display: 'swap',
});
const hind = Hind({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-hind',
  display: 'swap',
});
const notoSerifKannada = Noto_Serif_Kannada({
  subsets: ['kannada'],
  weight: ['400', '600', '700'],
  variable: '--font-noto-serif-kannada',
  display: 'swap',
});
const notoSansKannada = Noto_Sans_Kannada({
  subsets: ['kannada'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-sans-kannada',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'LocalRoots AI — India is made in small places',
    template: '%s · LocalRoots AI',
  },
  description:
    'Find verified local shops, weavers, kitchens, makers and hidden hotspots across India — with real reviews, regional languages, and an interactive India map.',
};
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#11143d',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html
      lang="en"
      className={`${eczar.variable} ${rozha.variable} ${hind.variable} ${notoSerifKannada.variable} ${notoSansKannada.variable}`}
    >
      <body className="flex min-h-screen flex-col">
        <Navbar user={user} />
        {user && !user.emailVerified && <VerifyBanner />}
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
