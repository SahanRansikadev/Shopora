import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Shopora — Your Marketplace. Your World.',
  description: 'Discover a world of shopping with Shopora, a modern multi-vendor marketplace connecting customers and independent sellers.',
  keywords: ['Shopora', 'online marketplace', 'multi-vendor', 'e-commerce'],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
