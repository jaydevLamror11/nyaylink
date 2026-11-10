import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NyayLink — India’s Legal Access Platform',
  description:
    'Constitutional legal access connecting citizens to verified Bar Council advocates with transparent fees and vernacular guidance.',
  icons: {
    icon: '/logo.svg',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FAF6EE',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-[#FAF6EE] text-[#1F1A12] antialiased min-h-screen selection:bg-[#8F6A2A]/25 selection:text-[#1F1A12]">
        {children}
      </body>
    </html>
  );
}
