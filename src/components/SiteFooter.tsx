'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useT } from '@/lib/i18n/locale';

const linkCls = 'nl-draw rounded-sm text-cream/75 hover:text-gold-soft';

/** Site footer: a night band that bookends the hero, plain columns, the required notices, and a monumental wordmark. */
export function SiteFooter() {
  const t = useT();
  return (
    <footer data-surface="dark" className="nl-colonnade relative overflow-hidden pt-16 text-cream sm:pt-20">
      <div className="mx-auto grid w-full max-w-wide gap-12 px-5 sm:px-8 md:grid-cols-[1.6fr_1fr_1fr] xl:px-10">
        <div>
          <Link href="/" className="inline-flex items-center gap-3 rounded-sm">
            <Image src="/logo.svg" alt="" width={28} height={32} />
            <span className="font-display text-[24px] font-medium text-gold-soft">NyayLink</span>
          </Link>
          <p className="mt-5 max-w-sm text-small text-cream/70">
            {t('India’s legal access platform. Plain-language information and a neutral directory of advocates.')}
          </p>
          <p className="mt-6 max-w-sm border-l border-gold/40 pl-4 text-caption text-stone">
            {t('General information, not legal advice. NyayLink does not endorse any advocate.')}
          </p>
        </div>

        <nav aria-label={t('Product')}>
          <h2 className="nl-eyebrow on-night">{t('Product')}</h2>
          <ul className="mt-5 space-y-3 text-small">
            <li><Link href="/ask" className={linkCls}>{t('Ask a question')}</Link></li>
            <li><Link href="/discover" className={linkCls}>{t('Find an advocate')}</Link></li>
            <li><Link href="/signup?role=advocate" className={linkCls}>{t('For advocates')}</Link></li>
          </ul>
        </nav>

        <nav aria-label={t('Account')}>
          <h2 className="nl-eyebrow on-night">{t('Account')}</h2>
          <ul className="mt-5 space-y-3 text-small">
            <li><Link href="/login" className={linkCls}>{t('Sign in')}</Link></li>
            <li><Link href="/signup" className={linkCls}>{t('Create an account')}</Link></li>
          </ul>
        </nav>
      </div>

      <div className="mx-auto mt-14 w-full max-w-wide px-5 sm:px-8 xl:px-10">
        <div className="flex flex-col gap-3 border-t border-gold/20 pt-6 text-caption text-stone sm:flex-row sm:items-center sm:justify-between">
          <p>{t('General information, not legal advice. For an emergency, call 112.')}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
            <Link href="/privacy" className={linkCls}>{t('Privacy Policy')}</Link>
            <Link href="/terms" className={linkCls}>{t('Terms of Use')}</Link>
            <p>&copy; {new Date().getFullYear()} NyayLink</p>
          </div>
        </div>
      </div>

      {/* The wordmark, cut off by the page edge like an inscription on a lintel. */}
      <p aria-hidden className="mt-10 select-none overflow-hidden whitespace-nowrap text-center font-display text-[clamp(4.5rem,21vw,20rem)] font-medium leading-[0.78] tracking-[-0.04em]">
        <span className="gold-text inline-block translate-y-[12%] opacity-90">NyayLink</span>
      </p>
    </footer>
  );
}
