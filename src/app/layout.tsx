import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export const metadata: Metadata = {
  title: 'SLV Academy — Concepts first. Confidence always.',
  description: 'Personalised online and offline coaching for Class 7–12, board exams, JEE and NEET in Jayanagar, Bengaluru.',
  openGraph: { title: 'SLV Academy — Concepts first. Confidence always.', description: 'Personalised coaching in Jayanagar, Bengaluru and online.', type: 'website' },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
