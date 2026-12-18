import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { VerifyBanner } from '@/components/VerifyBanner';
import { getCurrentUser } from '@/lib/server-api';

export const metadata: Metadata = {
  title: { default: 'LocalRoots AI — discover genuine local businesses in India', template: '%s · LocalRoots AI' },
  description: 'Find verified local shops, food, services and tourism spots across India, read genuine reviews, and help local businesses get seen.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#2a6e3d' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <Navbar />
        {user && !user.emailVerified && <VerifyBanner />}
        <main id="main" className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
