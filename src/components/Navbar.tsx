'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { homeForRole } from '@/lib/auth/redirect';
import { useSession } from '@/lib/auth/use-session';
import { useT } from '@/lib/i18n/locale';
import { N } from '@/lib/i18n/translate';
import { buttonClass } from '@/components/primitives/styles';
import { LanguageToggle } from './LanguageToggle';
import { BrandLogo } from './BrandLogo';

interface NavItem {
  label: string;
  path: string;
}

/** Nav items matching Mockup 1 */
const NAV_ITEMS: NavItem[] = [
  { label: N('Ask a question'), path: '/ask' },
  { label: N('Find an advocate'), path: '/discover' },
  { label: N('For advocates'), path: '/signup?role=advocate' },
];

export const Navbar: React.FC = () => {
  const t = useT();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const session = useSession();
  const dashboardHref = session ? homeForRole(session.role) : null;
  const homeLabel = session?.role === 'advocate' ? 'Dashboard' : session?.role === 'admin' ? 'Admin' : 'My cases';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 16);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMobileMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileMenuOpen]);

  const isActive = (item: NavItem) =>
    pathname === item.path || (item.path !== '/' && pathname.startsWith(item.path.split('?')[0]));

  const close = () => setMobileMenuOpen(false);

  return (
    <>
      <header
        className={`sticky inset-x-0 top-0 z-40 border-b border-line transition-all duration-base ${
          scrolled ? 'bg-paper/95 backdrop-blur-md shadow-xs' : 'bg-paper'
        }`}
      >
        <nav
          aria-label={t('Primary')}
          className="mx-auto flex h-[72px] w-full max-w-wide items-center justify-between gap-4 px-5 sm:px-8 xl:px-10"
        >
          {/* Logo with brass interlocking loop */}
          <div className="flex shrink-0 items-center">
            <BrandLogo size="md" />
          </div>

          {/* Center Links */}
          <ul data-nl="nav-links" className="hidden items-center gap-[clamp(20px,2.2vw,36px)] md:flex">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item);
              return (
                <li key={item.label}>
                  <Link
                    href={item.path}
                    aria-current={active ? 'page' : undefined}
                    className={`block py-1.5 text-small font-normal transition-colors duration-base ${
                      active
                        ? 'font-medium text-forest underline underline-offset-8 decoration-2'
                        : 'text-ink-soft hover:text-forest'
                    }`}
                  >
                    {t(item.label)}
                  </Link>
                </li>
              );
            })}
          </ul>

          {/* Right actions: Language toggle, Sign in, Get started */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <LanguageToggle tone="light" />

            {dashboardHref ? (
              <Link href={dashboardHref} className={buttonClass({ variant: 'primary', size: 'sm' })}>
                <span data-nl="nav-cta">{t(homeLabel)} &rarr;</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden whitespace-nowrap rounded-control border border-line-strong bg-raised px-4 py-2 text-small font-normal text-ink transition-colors duration-base hover:border-forest/40 hover:text-forest sm:inline-block"
                >
                  {t('Sign in')}
                </Link>
                <Link
                  href="/signup"
                  className={buttonClass({
                    variant: 'primary',
                    size: 'sm',
                    className: 'hidden sm:inline-flex !bg-forest hover:!bg-forest-deep text-white px-5',
                  })}
                >
                  <span data-nl="nav-cta">{t('Get started')}</span>
                </Link>
              </>
            )}

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="-mr-2 flex h-11 w-11 items-center justify-center rounded-control text-ink hover:bg-sunk md:hidden"
              aria-label={mobileMenuOpen ? t('Close navigation menu') : t('Open navigation menu')}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-menu"
          className="nl-fade-in fixed inset-x-0 bottom-0 top-[72px] z-50 flex flex-col justify-between overflow-y-auto bg-paper px-6 pb-8 pt-4 md:hidden"
        >
          <ul className="mx-auto w-full max-w-prose space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item);
              return (
                <li key={item.label} className="border-b border-line">
                  <Link
                    href={item.path}
                    onClick={close}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[52px] items-center py-3 font-display text-[22px] transition-colors duration-base ${
                      active ? 'text-forest font-medium' : 'text-ink hover:text-forest'
                    }`}
                  >
                    {t(item.label)}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mx-auto mt-8 flex w-full max-w-prose flex-col gap-3">
            {dashboardHref ? (
              <Link
                href={dashboardHref}
                onClick={close}
                className={buttonClass({ variant: 'primary', size: 'lg', full: true })}
              >
                {t(homeLabel)} &rarr;
              </Link>
            ) : (
              <>
                <Link
                  href="/signup"
                  onClick={close}
                  className={buttonClass({ variant: 'primary', size: 'lg', full: true })}
                >
                  {t('Get started')}
                </Link>
                <Link
                  href="/login"
                  onClick={close}
                  className={buttonClass({ variant: 'secondary', size: 'lg', full: true })}
                >
                  {t('Sign in')}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
};
