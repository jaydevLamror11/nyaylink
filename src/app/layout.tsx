import type { Metadata, Viewport } from 'next';
import {
  IBM_Plex_Mono,
  Newsreader,
  Noto_Sans_Devanagari,
  Noto_Serif_Devanagari,
  Geist,
} from 'next/font/google';
import './globals.css';
import { ApiStatusBanner } from '@/components/ApiStatusBanner';
import { ApiWarmUp } from '@/components/ApiWarmUp';
import { LocaleProvider } from '@/lib/i18n/locale';
import { metaText, resolveLocale } from '@/lib/i18n/server';

// Newsreader + Geist. Hindi faces are Unicode-ranged and never preloaded on English pages.
const display = Newsreader({ subsets: ['latin'], weight: ['500', '600', '700'], style: ['normal'], variable: '--nf-display', display: 'swap' });
// The italic is used in only a few places (a pull quote), so it is a separate font that is not preloaded; globals.css
// applies it to `.font-display.italic`.
const displayItalic = Newsreader({ subsets: ['latin'], axes: ['opsz'], style: ['italic'], variable: '--nf-display-italic', display: 'swap', preload: false });
const body = Geist({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--nf-body', display: 'swap' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--nf-mono', display: 'swap', preload: false });
const devaSerif = Noto_Serif_Devanagari({ subsets: ['devanagari'], weight: ['500', '600', '700'], variable: '--nf-deva-serif', display: 'swap', preload: false });
const devaSans = Noto_Sans_Devanagari({ subsets: ['devanagari'], weight: ['400', '500', '600'], variable: '--nf-deva-sans', display: 'swap', preload: false });

const fontVars = [display, displayItalic, body, mono, devaSerif, devaSans].map((f) => f.variable).join(' ');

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
  // Matches the paper-coloured header (--c-paper).
  themeColor: '#F5F0E6',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { locale, detected } = await resolveLocale();
  return (
    <html lang={locale} className={fontVars}>
      <body className="min-h-screen bg-paper text-ink antialiased selection:bg-sage selection:text-ink">
        <LocaleProvider initial={locale} detected={detected}>
          {children}
          <ApiWarmUp />
          <ApiStatusBanner />
        </LocaleProvider>
      </body>
    </html>
  );
}
