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
      <body className="bg-[#0A0E16] text-[#F3EDE2] antialiased min-h-screen selection:bg-[#C9A46A]/25 selection:text-[#F3EDE2]">
        {children}
      </body>
    </html>
  );
}
