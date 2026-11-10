import type { Metadata, Viewport } from 'next';
import './globals.css';
import { LocaleProvider } from '@/lib/i18n/locale';
import { metaText, resolveLocale } from '@/lib/i18n/server';

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await metaText(
      'NyayLink — India’s Legal Access Platform',
      'Constitutional legal access connecting citizens to verified Bar Council advocates with transparent fees and vernacular guidance.',
    )),
    icons: {
      icon: '/logo.svg',
    },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0A0E16',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale, detected } = await resolveLocale();
  return (
    <html lang={locale}>
      <body className="bg-[#FAF6EE] text-[#1F1A12] antialiased min-h-screen selection:bg-[#8F6A2A]/25 selection:text-[#1F1A12]">
        <LocaleProvider initial={locale} detected={detected}>
          {children}
        </LocaleProvider>
      </body>
    </html>
  );
}
