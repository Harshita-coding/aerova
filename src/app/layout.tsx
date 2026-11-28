import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AEROVA — AI-Powered Urban Air Intelligence Platform',
  description: 'Understand Your Air. Own Your Day. Real-time air intelligence, smart daily routines, and smog survival for urban families.',
  keywords: ['air quality', 'smog survival', 'AQI', 'urban pollution', 'PM2.5', 'clean air missions', 'indoor air guardian'],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0B1512',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-aerova-bg text-aerova-cream selection:bg-emerald-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
