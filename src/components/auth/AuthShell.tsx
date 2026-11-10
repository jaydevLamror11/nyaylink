'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, type MouseEvent, type ReactNode } from 'react';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useAuthT } from '@/lib/i18n/auth';
import { N } from '@/lib/i18n/translate';
import { useT } from '@/lib/i18n/locale';
import { Toaster } from './toast';

const ASIDE_POINTS = [
  {
    title: N('Ask in your own language'),
    body: N('Describe your situation in Hindi, English or ten other languages. No account is needed to ask.'),
  },
  {
    title: N('Private by default'),
    body: N('We ask only for what we need. Voice is turned into text and is not recorded.'),
  },
  {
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
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-paper" onClickCapture={guard}>
      <div aria-hidden className="nl-auth-photo pointer-events-none absolute inset-x-0 top-0" />

      <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8 sm:py-6">
        <Link href="/" className="flex items-center gap-2.5 rounded-control">
          <Image src="/logo-dark.svg" alt="" width={28} height={32} priority />
          <span className="font-display text-h3 font-medium text-ink">{t.brand}</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/" className="inline-flex min-h-11 items-center gap-1 rounded-control text-caption text-muted transition-colors hover:text-ink">
            <span aria-hidden>&larr; </span>
            {t.backHome}
          </Link>
          <LanguageToggle />
        </div>
      </header>

      <main className="relative z-10 mx-auto flex min-h-[calc(100dvh-88px)] w-full max-w-6xl flex-col items-center justify-center gap-12 px-4 pb-12 pt-2 sm:pt-4 lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:px-8">
        <aside className="hidden max-w-[400px] lg:block" aria-label={tr('About NyayLink')}>
          <p className="font-display text-h2 font-medium text-ink">{tr('Legal help that starts with a conversation.')}</p>
          <ul className="mt-10 divide-y divide-line-soft border-y border-line-soft">
            {ASIDE_POINTS.map((p) => (
              <li key={p.title} className="py-5">
                <span className="block text-small font-medium text-ink">{tr(p.title)}</span>
                <span className="mt-1 block text-small text-muted">{tr(p.body)}</span>
              </li>
            ))}
          </ul>
        </aside>

        <div className="flex w-full flex-col items-center lg:w-auto lg:shrink-0">
          <div
            className={`nl-fade-up nl-auth-card relative w-full rounded-sheet border border-line bg-raised p-6 shadow-lift sm:p-10 ${
              wide ? 'sm:w-[560px] sm:max-w-[560px]' : 'sm:w-[440px] sm:max-w-[440px]'
            }`}
          >
            {children}
          </div>
          <p className="mt-5 max-w-[440px] text-center text-caption text-muted">{t.disclaimer}</p>
        </div>
      </main>
      <Toaster />
    </div>
  );
}
