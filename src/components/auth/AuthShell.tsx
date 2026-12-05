'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, type MouseEvent, type ReactNode } from 'react';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useAuthT } from '@/lib/i18n/auth';
import { useT } from '@/lib/i18n/locale';
import { Toaster } from './toast';

interface AuthShellProps {
  children: ReactNode;
  wide?: boolean;
  /** When true, warn before leaving the page (unsaved form data). */
  dirty?: boolean;
}

export function AuthShell({ children, wide = false, dirty = false }: AuthShellProps) {
  const t = useAuthT();
  const tt = useT();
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

      <main className="relative z-10 mx-auto grid min-h-[calc(100dvh-88px)] w-full max-w-7xl grid-cols-1 items-center px-4 pb-10 pt-2 sm:pt-4 lg:grid-cols-[43%_57%] lg:items-center lg:px-8">
        <aside aria-hidden className="hidden lg:block">
          <div className="relative h-[calc(100dvh-132px)] min-h-[540px] max-h-[780px] w-full overflow-hidden rounded-sheet border border-line/60 shadow-lift">
            <Image
              src="/auth-corridor.jpg"
              alt=""
              fill
              priority
              sizes="(min-width: 1024px) 43vw, 0px"
              className="object-cover object-center"
            />
            {/* Night falls over the colonnade; the hero's motto sits in its light. */}
            <div className="absolute inset-0 bg-gradient-to-t from-night via-night/45 to-night/10" />
            <div data-surface="dark" className="absolute inset-x-0 bottom-0 p-8 xl:p-10">
              <p className="nl-eyebrow on-night">{tt('India’s Legal Access Platform')}</p>
              <p className="mt-4 font-display text-[clamp(2.25rem,3.6vw,3.5rem)] font-medium leading-[1.02]">
                <span className="gold-text">{tt('Justice,')} {tt('Made')}<br />{tt('Accessible.')}</span>
              </p>
            </div>
          </div>
        </aside>

        <div className="flex w-full flex-col items-center justify-center lg:px-10">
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
