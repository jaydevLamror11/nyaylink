'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { buttonClass } from '@/components/primitives/styles';
import { useT } from '@/lib/i18n/locale';

export function NotFoundView() {
  const t = useT();
  return (
    <div className="flex min-h-[100dvh] flex-col bg-paper text-ink">
      <Navbar />
      <main id="main-content" className="flex flex-1 flex-col items-center justify-center px-gutter py-section-sm text-center">
        <Image src="/logo-dark.svg" alt="" width={44} height={50} />
        <p aria-hidden className="mt-8 font-display text-[clamp(96px,22vw,200px)] font-medium leading-none text-bronze-deep">
          404
        </p>
        <h1 className="mt-4 font-display text-h1 font-medium text-ink">{t('This page could not be found')}</h1>
        <p className="mt-4 max-w-md text-lead text-muted">
          {t('The link may be broken or the page may have moved. You can go back home, ask a question or look for an advocate.')}
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className={buttonClass({ variant: 'primary', size: 'md' })}>
            {t('Back to home')}
          </Link>
          <Link href="/ask" className={buttonClass({ variant: 'secondary', size: 'md' })}>{t('Ask a question')}</Link>
          <Link href="/discover" className={buttonClass({ variant: 'secondary', size: 'md' })}>{t('Find an advocate')}</Link>
        </div>
        <p className="mt-12 text-caption text-muted">{t('For an emergency, call 112.')}</p>
      </main>
    </div>
  );
}
