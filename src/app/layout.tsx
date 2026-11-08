import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NyayLink — India’s Legal Access Platform',
  description:
    'Constitutional legal access connecting citizens to verified Bar Council advocates with transparent fees and vernacular guidance.',
  icons: {
    icon: '/logo.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600&family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap"
          rel="stylesheet"
        />
        <link rel="preload" href="/hero/court-bg.jpg" as="image" />
      </head>
      <body className="bg-[#0A0E16] text-[#F3EDE2] antialiased min-h-screen selection:bg-[#C9A46A]/25 selection:text-[#F3EDE2]">
        {children}
      </body>
    </html>
  );
}
