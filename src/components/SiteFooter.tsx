'use client';

import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { useT } from '@/lib/i18n/locale';

const footerLink = 'inline-flex min-h-11 items-center rounded-control text-small text-muted transition-colors hover:text-forest hover:underline underline-offset-4';

export function SiteFooter() {
  const t = useT();
  return (
    <footer className="border-t border-line bg-paper pb-6 pt-12 sm:pt-16">
      <div className="mx-auto grid max-w-wide gap-8 px-5 sm:px-8 md:grid-cols-[1.3fr_1fr_1.1fr] xl:px-5">
        <div>
          <Link href="/" aria-label={t('NyayLink home')} className="inline-flex rounded-control"><Logo className="h-11 w-48" /></Link>
          <p className="mt-4 max-w-sm text-small leading-relaxed text-muted">{t('India’s legal access platform. Plain-language information and a neutral directory of advocates.')}</p>
        </div>
        <nav aria-label={t('Explore NyayLink')}>
          <h2 className="mb-3 text-eyebrow font-semibold uppercase text-bronze">{t('Explore')}</h2>
          <ul>
            <li><Link href="/ask" className={footerLink}>{t('Ask a question')}</Link></li>
            <li><Link href="/discover" className={footerLink}>{t('Find an advocate')}</Link></li>
            <li><Link href="/signup?role=advocate" className={footerLink}>{t('For advocates')}</Link></li>
            <li><Link href="/login" className={footerLink}>{t('Sign in')}</Link></li>
          </ul>
        </nav>
        <div>
          <h2 className="mb-3 text-eyebrow font-semibold uppercase text-bronze">{t('Help when it matters')}</h2>
          <p className="text-small text-muted">{t('Emergency assistance')}</p>
          <a href="tel:112" aria-label={t('Call 112 for emergency assistance')} className="mt-1 inline-flex min-h-11 items-center rounded-control font-display text-[30px] font-medium text-forest hover:text-bronze">112</a>
          <p className="mt-3 text-small text-muted">{t('Free legal aid')}</p>
          <a href="tel:15100" aria-label={t('Call NALSA on 15100 for free legal aid')} className="inline-flex min-h-11 items-center rounded-control text-small font-medium text-forest hover:underline">NALSA 15100</a>
          <p className="mt-1 max-w-xs text-caption leading-relaxed text-muted">{t('You can also contact your District Legal Services Authority (DLSA).')}</p>
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-wide px-5 sm:px-8 xl:px-5">
        <div className="border-t border-line pt-6">
          <p className="max-w-prose text-caption leading-relaxed text-muted">{t('General information, not legal advice. NyayLink does not endorse any advocate.')}</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-1">
            <p className="text-caption text-muted">&copy; {new Date().getFullYear()} NyayLink</p>
            <nav aria-label={t('Legal information')} className="flex flex-wrap gap-x-5">
              <Link href="/privacy" className={footerLink}>{t('Privacy Policy')}</Link>
              <Link href="/terms" className={footerLink}>{t('Terms of Use')}</Link>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
