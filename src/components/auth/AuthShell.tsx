'use client';

import Link from 'next/link';
import { useEffect, type MouseEvent, type ReactNode } from 'react';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useAuthT } from '@/lib/i18n/auth';
import { Toaster } from './toast';
import { BrandLogo } from '@/components/BrandLogo';
import { CourtTabs } from '@/components/decorative/CourtTabs';
import { PixelArtwork } from '@/components/decorative/PixelArtwork';

interface AuthShellProps {
  children: ReactNode;
  wide?: boolean;
  dirty?: boolean;
}

export function AuthShell({ children, wide = false, dirty = false }: AuthShellProps) {
  const t = useAuthT();

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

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
    <div className="relative min-h-[100dvh] w-full bg-paper flex flex-col" onClickCapture={guard}>
      {/* Top Header */}
      <header className="relative z-10 flex items-center justify-between px-5 py-4 sm:px-8 border-b border-line bg-paper/95 backdrop-blur-sm">
        <div className="flex items-center">
          <BrandLogo size="md" />
        </div>
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-control text-[14px] text-muted transition-colors hover:text-forest font-medium"
          >
            <span aria-hidden>&larr; </span>
            {t.backHome}
          </Link>
          <LanguageToggle tone="light" />
        </div>
      </header>

      {/* Main Auth Workspace */}
      <main className="relative z-10 mx-auto flex-1 flex items-center justify-center w-full px-4 py-8 sm:py-12">
        <div className="w-full max-w-[1080px] flex flex-col lg:flex-row items-center justify-center gap-8 xl:gap-12">
          {/* Left Form Column */}
          <div className={`w-full ${wide ? 'max-w-[580px]' : 'max-w-[460px]'}`}>
            {/* Subtle court-file tabs above the focused card */}
            <div className="flex justify-end px-4 mb-[-1px]">
              <CourtTabs className="opacity-90" />
            </div>

            {/* Focused Form Panel */}
            <div className="nl-fade-up relative w-full rounded-[22px] border border-line bg-raised p-6 sm:p-9 shadow-paper">
              {children}
            </div>

            {/* Legal / Privacy Disclaimer */}
            <p className="mt-4 text-center text-caption text-muted">
              {t.disclaimer}
            </p>
          </div>

          {/* Right Column: Restrained Reference-Quality Mosaic beside form on Desktop (hidden on mobile) */}
          <div className="hidden lg:flex flex-col items-center justify-center w-[380px] xl:w-[420px] shrink-0">
            <div className="w-full">
              <div className="flex justify-end px-3 mb-[-1px]">
                <CourtTabs className="opacity-80" />
              </div>
              <div className="rounded-[22px] border border-line bg-raised p-3 shadow-paper overflow-hidden">
                <div className="relative w-full aspect-[4/4.5] rounded-[16px] overflow-hidden border border-line bg-[#0B1C15]">
                  <PixelArtwork variant="intake" className="w-full h-full" />
                </div>
              </div>
            </div>
            <p className="mt-4 text-center text-caption tracking-wide text-brass-deep font-medium uppercase">
              Neutral • Factual • Verified
            </p>
          </div>
        </div>
      </main>

      <Toaster />
    </div>
  );
}
