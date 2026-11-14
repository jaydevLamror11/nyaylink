'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { homeForRole } from '@/lib/auth/redirect';
import { useSession } from '@/lib/auth/use-session';
import { useLocale, useT } from '@/lib/i18n/locale';
import { buttonClass } from '@/components/primitives/styles';

const PUBLIC_LINKS = [
  { label: 'Ask a question', href: '/ask' },
  { label: 'Find an advocate', href: '/discover' },
  { label: 'For advocates', href: '/#for-advocates' },
] as const;

/** Public language names stay recognisable in either interface language. */
function PublicLanguages() {
  const { locale, setLocale } = useLocale();
  const t = useT();
  return (
    <div className="inline-flex shrink-0 items-center gap-0.5" role="group" aria-label={t('Interface language')}>
      <button type="button" lang="en" aria-label={`${t('Read in English')} (EN)`} aria-pressed={locale === 'en'} onClick={() => setLocale('en')} className={`inline-flex h-11 min-w-11 items-center justify-center rounded-control px-2.5 text-small font-medium transition-colors hover:bg-sage ${locale === 'en' ? 'bg-sage text-forest' : 'text-muted'}`}>EN</button>
      <span aria-hidden className="text-muted">/</span>
      <button type="button" lang="hi" aria-label={`${t('Read in Hindi')} (हिंदी)`} aria-pressed={locale === 'hi'} onClick={() => setLocale('hi')} className={`inline-flex h-11 min-w-11 items-center justify-center rounded-control px-2.5 text-small font-medium transition-colors hover:bg-sage ${locale === 'hi' ? 'bg-sage text-forest' : 'text-muted'}`}>हिंदी</button>
    </div>
  );
}

/** Native modal semantics provide an inert background and a full-height mobile focus boundary. */
function MobileNavigation({ onClose, dashboardHref, homeLabel }: { onClose: () => void; dashboardHref: string | null; homeLabel: string }) {
  const t = useT();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    closeRef.current?.focus();
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1280px)');
    const closeOnDesktop = () => { if (desktop.matches) onClose(); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, [onClose]);

  return (
    <dialog ref={dialogRef} data-lenis-prevent id="public-mobile-menu" aria-label={t('Navigation menu')} onCancel={(event) => { event.preventDefault(); onClose(); }} className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto border-0 bg-paper p-0 text-ink backdrop:bg-paper">
      <div className="flex min-h-full flex-col px-5 pb-[max(24px,env(safe-area-inset-bottom))] sm:px-8">
        <div className="flex h-20 shrink-0 items-center justify-between border-b border-line">
          <Link href="/" onClick={onClose} aria-label={t('NyayLink home')} className="rounded-control"><Logo className="h-10 w-44" /></Link>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={t('Close navigation menu')} className="inline-flex h-11 w-11 items-center justify-center rounded-control text-forest hover:bg-sage"><X className="h-6 w-6" aria-hidden /></button>
        </div>
        <nav aria-label={t('Primary')} className="py-8">
          <ul className="divide-y divide-line">
            {PUBLIC_LINKS.map((item) => <li key={item.href}><Link href={item.href} onClick={onClose} className="flex min-h-20 items-center rounded-control py-4 font-display text-[32px] font-medium leading-tight text-forest hover:text-bronze">{t(item.label)}</Link></li>)}
          </ul>
        </nav>
        <div className="border-t border-line py-5"><PublicLanguages /></div>
        <div className="mt-auto grid gap-3 pt-6">
          {dashboardHref ? <Link href={dashboardHref} onClick={onClose} className={buttonClass({ full: true })}>{t(homeLabel)}</Link> : <>
            <Link href="/signup" onClick={onClose} className={buttonClass({ full: true })}>{t('Get started')}</Link>
            <Link href="/login" onClick={onClose} className={buttonClass({ variant: 'secondary', full: true })}>{t('Sign in')}</Link>
          </>}
          <p className="mt-4 text-caption text-muted">{t('General information, not legal advice. NyayLink does not endorse any advocate.')}</p>
        </div>
      </div>
    </dialog>
  );
}

export function Navbar() {
  const t = useT();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const session = useSession();
  const dashboardHref = session ? homeForRole(session.role) : null;
  const homeLabel = session?.role === 'advocate' ? 'Dashboard' : session?.role === 'admin' ? 'Admin' : 'My cases';

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    const frame = requestAnimationFrame(update);
    window.addEventListener('scroll', update, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', update); };
  }, []);

  const close = () => setMobileMenuOpen(false);
  return (
    // Reserve the initial bar height: compacting the fixed surface cannot shift page content.
    <div className="h-16 xl:h-[76px]">
      <header data-public-nav data-compact={scrolled ? 'true' : 'false'} className={`fixed inset-x-0 top-0 z-40 border-b border-line bg-paper transition-[box-shadow] duration-base ${scrolled ? 'shadow-paper' : ''}`}>
        <nav aria-label={t('Primary')} className={`mx-auto flex h-16 w-full max-w-wide items-center justify-between gap-3 px-5 sm:px-8 xl:gap-5 xl:px-5 ${scrolled ? 'xl:h-16' : 'xl:h-[76px]'}`}>
          <Link href="/" aria-label={t('NyayLink home')} className="shrink-0 rounded-control"><Logo className="h-9 w-40 sm:h-10 sm:w-44" /></Link>
          <ul className="hidden items-center gap-7 xl:flex">
            {PUBLIC_LINKS.map((item) => <li key={item.href}><Link href={item.href} aria-current={pathname === item.href ? 'page' : undefined} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-control text-small font-medium text-ink hover:text-bronze">{t(item.label)}</Link></li>)}
          </ul>
          <div className="hidden items-center gap-3 xl:flex">
            <div className="mr-1 border-r border-line pr-4"><PublicLanguages /></div>
            {dashboardHref ? <Link href={dashboardHref} className={buttonClass({ size: 'md' })}>{t(homeLabel)}</Link> : <>
              <Link href="/login" className={buttonClass({ variant: 'secondary', size: 'md' })}>{t('Sign in')}</Link>
              <Link href="/signup" className={buttonClass({ size: 'md' })}>{t('Get started')}</Link>
            </>}
          </div>
          <div className="flex items-center gap-2 xl:hidden">
            <Link href="/ask" className={buttonClass({ size: 'sm' })}>{t('Ask')}</Link>
            <button type="button" onClick={() => setMobileMenuOpen(true)} aria-label={t('Open navigation menu')} aria-expanded={mobileMenuOpen} aria-controls="public-mobile-menu" className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-control text-forest hover:bg-sage"><Menu className="h-6 w-6" aria-hidden /></button>
          </div>
        </nav>
      </header>
      {mobileMenuOpen && <MobileNavigation onClose={close} dashboardHref={dashboardHref} homeLabel={homeLabel} />}
    </div>
  );
}
