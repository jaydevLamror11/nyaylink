'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useT } from '@/lib/i18n/locale';

const linkCls = 'rounded-sm text-muted transition-colors duration-base hover:text-ink';

/** Site footer on paper: a bronze rule on top, plain columns, small print below a hairline. */
export function SiteFooter() {
  const t = useT();
  return (
    <footer className="border-t-2 border-bronze/40 bg-paper py-14">
      <div className="mx-auto grid w-full max-w-page gap-10 px-5 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-3 rounded-sm">
            <Image src="/logo.svg" alt="" width={28} height={32} />
            <span className="font-display text-[24px] font-medium text-ink">NyayLink</span>
          </Link>
          <p className="mt-4 max-w-sm text-small text-muted">
            {t('India’s legal access platform. Plain-language information and a neutral directory of advocates.')}
          </p>
        </div>

        <nav aria-label={t('Product')}>
          <h2 className="text-eyebrow uppercase text-bronze-deep">{t('Product')}</h2>
          <ul className="mt-4 space-y-2.5 text-small">
            <li><Link href="/ask" className={linkCls}>{t('Ask a question')}</Link></li>
            <li><Link href="/discover" className={linkCls}>{t('Find an advocate')}</Link></li>
            <li><Link href="/signup?role=advocate" className={linkCls}>{t('For advocates')}</Link></li>
          </ul>
        </nav>

        <nav aria-label={t('Account')}>
          <h2 className="text-eyebrow uppercase text-bronze-deep">{t('Account')}</h2>
          <ul className="mt-4 space-y-2.5 text-small">
            <li><Link href="/login" className={linkCls}>{t('Sign in')}</Link></li>
            <li><Link href="/signup" className={linkCls}>{t('Create an account')}</Link></li>
          </ul>
        </nav>
      </div>

        <div className="mx-auto mt-12 w-full max-w-page px-5 sm:px-8">
        <div className="flex flex-col gap-2 border-t border-line pt-6 text-caption text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>{t('General information, not legal advice. NyayLink does not endorse any advocate.')} {t('For an emergency, call 112.')}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link href="/privacy" className={linkCls}>{t('Privacy Policy')}</Link>
            <Link href="/terms" className={linkCls}>{t('Terms of Use')}</Link>
            <p>&copy; {new Date().getFullYear()} NyayLink</p>
          </div>
        </div>
      </div>
  </footer>
  );
}
