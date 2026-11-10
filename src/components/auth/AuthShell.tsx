'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, type MouseEvent, type ReactNode } from 'react';
import { Lock, MessageSquareText, Scale } from 'lucide-react';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useAuthT } from '@/lib/i18n/auth';
import { N } from '@/lib/i18n/translate';
import { useT } from '@/lib/i18n/locale';
import { Toaster } from './toast';

const ASIDE_POINTS = [
  {
    icon: MessageSquareText,
    title: N('Ask in your own language'),
    body: N('Describe your situation in Hindi, English or ten other languages. No account is needed to ask.'),
  },
  {
    icon: Lock,
    title: N('Private by default'),
    body: N('We ask only for what we need. Voice is turned into text and is not recorded.'),
  },
  {
    icon: Scale,
    title: N('A neutral advocate directory'),
    body: N('Advocates are listed newest first. Position is never sold and profiles cannot advertise.'),
  },
];

interface AuthShellProps {
  children: ReactNode;
  wide?: boolean;
  /** When true, warn before leaving the page (unsaved form data). */
  dirty?: boolean;
}

export function AuthShell({ children, wide = false, dirty = false }: AuthShellProps) {
  const t = useAuthT();
  const tr = useT();
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  // Client-side navigation does not fire beforeunload, so confirm in-shell link clicks.
  const guard = (e: MouseEvent<HTMLElement>) => {
    if (!dirty) return;
    const anchor = (e.target as HTMLElement).closest('a');
    if (!anchor || anchor.getAttribute('href')?.startsWith('#')) return;
    if (!window.confirm(t.signup.unsaved)) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-[#FAF6EE]" onClickCapture={guard}>
      <div aria-hidden className="nl-auth-photo pointer-events-none absolute inset-x-0 top-0" />

      <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8 sm:py-6">
        <Link href="/" className="flex items-center gap-2.5 rounded-md">
          <Image src="/logo-dark.svg" alt="" width={28} height={32} priority />
          <span className="font-playfair text-[22px] font-medium tracking-tight text-[#1F1A12]">{t.brand}</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/" className="text-[13px] text-[#6A6154] transition-colors hover:text-[#1F1A12]">
            <span aria-hidden>&larr; </span>
            {t.backHome}
          </Link>
          <LanguageToggle />
        </div>
      </header>

      <main className="relative z-10 mx-auto flex min-h-[calc(100dvh-88px)] w-full max-w-6xl flex-col items-center justify-center gap-12 px-4 pb-12 pt-2 sm:pt-4 lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:px-8">
        <aside className="hidden max-w-[400px] lg:block" aria-label={tr('About NyayLink')}>
          <p className="text-[12px] uppercase tracking-[0.3em] text-[#8F6A2A]">{tr('India’s legal access platform')}</p>
          <p className="mt-5 font-playfair text-[40px] font-medium leading-[1.15] text-[#1F1A12]">
            {tr('Legal help that starts with a conversation.')}
          </p>
          <ul className="mt-10 space-y-6">
            {ASIDE_POINTS.map((p) => (
              <li key={p.title} className="flex gap-4">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[rgba(143,106,42,0.4)] text-[#8F6A2A]">
                  <p.icon className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden />
                </span>
                <span>
                  <span className="block text-[15px] font-medium text-[#1F1A12]">{tr(p.title)}</span>
                  <span className="mt-1 block text-[14px] leading-relaxed text-[#6A6154]">{tr(p.body)}</span>
                </span>
              </li>
            ))}
          </ul>
        </aside>

        <div className="flex w-full flex-col items-center lg:w-auto lg:shrink-0">
          <div
            className={`nl-fade-up nl-auth-card relative w-full overflow-hidden rounded-[12px] border border-[rgba(31,26,18,0.12)] bg-[#FFFFFF] p-6 shadow-[0_20px_60px_rgba(60,40,10,0.12)] sm:p-10 ${
              wide ? 'sm:w-[560px] sm:max-w-[560px]' : 'sm:w-[440px] sm:max-w-[440px]'
            }`}
          >
            <span aria-hidden className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#8F6A2A] to-transparent" />
            {children}
          </div>
          <p className="mt-5 text-center text-[12px] text-[#6A6154]">{t.disclaimer}</p>
        </div>
      </main>
      <Toaster />
    </div>
  );
}
