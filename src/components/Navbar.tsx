'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { homeForRole } from '@/lib/auth/redirect';
import { useSession } from '@/lib/auth/use-session';
import { useT } from '@/lib/i18n/locale';
import { N } from '@/lib/i18n/translate';
import { buttonClass } from '@/components/primitives/styles';
import { LanguageToggle } from './LanguageToggle';

interface NavItem {
  label: string;
  /** Section id on the home page. On other pages the item links to `/#section`. */
  section?: string;
  /** Page the item opens. Required when there is no section. */
  path?: string;
}

/** The same links on every page that uses this header. */
const NAV_ITEMS: NavItem[] = [
  { label: N('Home'), section: 'home', path: '/' },
  { label: N('About'), section: 'about' },
  { label: N('Features'), section: 'features' },
  { label: N('Practice areas'), section: 'areas' },
  { label: N('Ask a question'), path: '/ask' },
  { label: N('Find an advocate'), path: '/discover' },
];

const SECTION_IDS = NAV_ITEMS.flatMap((i) => (i.section ? [i.section] : []));

export const Navbar: React.FC = () => {
  const t = useT();
  const pathname = usePathname();
  const onHome = pathname === '/';
  const [activeSection, setActiveSection] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const session = useSession();
  const dashboardHref = session ? homeForRole(session.role) : null;
  // Clients get their cases, advocates their dashboard, admins the admin screen.
  const homeLabel = session?.role === 'advocate' ? 'Dashboard' : session?.role === 'admin' ? 'Admin' : 'My cases';

  useEffect(() => {
    if (!onHome) return;
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      // The active section is the last one whose top has passed the header.
      let current = SECTION_IDS[0];
      for (const id of SECTION_IDS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 120) current = id;
      }
      setActiveSection(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [onHome]);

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

  const hrefFor = (item: NavItem) =>
    onHome && item.section ? `#${item.section}` : (item.path ?? `/#${item.section}`);

  const goToSection = (e: React.MouseEvent, item: NavItem) => {
    if (!onHome || !item.section) return;
    const el = document.getElementById(item.section);
    if (!el) return;
    e.preventDefault();
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', `#${item.section}`);
    setMobileMenuOpen(false);
  };

  const isActive = (item: NavItem) =>
    onHome ? item.section === activeSection : !!item.path && item.path !== '/' && pathname.startsWith(item.path);

  // On the home page the bar floats over the hero (light text, no fill) until the page scrolls;
  // everywhere else, and whenever the menu is open, it is paper with an ink wordmark.
  const solid = scrolled || mobileMenuOpen || !onHome;

  const close = () => setMobileMenuOpen(false);
  const ctaCls = solid
    ? buttonClass({ variant: 'primary', size: 'sm' })
    : 'inline-flex h-10 items-center justify-center whitespace-nowrap rounded-control border border-gold px-4 text-caption font-medium text-gold-soft transition-colors duration-base hover:bg-gold hover:text-night';

  return (
    <>
    <header
      data-surface={solid ? undefined : 'dark'}
      className={`${onHome ? 'fixed' : 'sticky'} inset-x-0 top-0 z-40 border-b transition-colors duration-slow ease-standard ${
        solid ? `border-line ${mobileMenuOpen ? 'bg-paper' : 'bg-paper/95 backdrop-blur-md'}` : 'border-gold/15 bg-transparent'
      }`}
    >
      <nav
        aria-label={t('Primary')}
        className="mx-auto flex h-[72px] w-full max-w-wide items-center justify-between gap-4 px-5 sm:px-8 xl:px-10"
      >
        <Link href="/" className="flex shrink-0 items-center gap-3 rounded-sm">
          <span className="relative block aspect-[40/46] w-[32px] shrink-0 sm:w-[36px]">
            <Image src={solid ? '/logo-dark.svg' : '/logo.svg'} alt="" fill priority className="object-contain" />
          </span>
          <span
            data-nl="nav-logo"
            className={`pt-0.5 font-display text-[28px] font-medium leading-none transition-colors duration-slow ${
              solid ? 'text-ink' : 'text-gold-soft'
            }`}
          >
            NyayLink
          </span>
        </Link>

        <ul data-nl="nav-links" className="hidden items-center gap-[clamp(16px,1.7vw,32px)] xl:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            return (
              <li key={item.label}>
                <a
                  href={hrefFor(item)}
                  onClick={(e) => goToSection(e, item)}
                  aria-current={active ? 'true' : undefined}
                  className={`block whitespace-nowrap border-b-2 py-1.5 text-small transition-colors duration-base ${
                    solid
                      ? active
                        ? 'border-bronze text-ink'
                        : 'border-transparent text-muted hover:text-ink'
                      : active
                        ? 'border-gold text-cream'
                        : 'border-transparent text-cream/80 hover:text-cream'
                  }`}
                >
                  {t(item.label)}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageToggle tone={solid ? 'light' : 'dark'} />
          {dashboardHref ? (
            <Link href={dashboardHref} className={`hidden sm:inline-flex ${ctaCls}`}>
              <span data-nl="nav-cta">{t(homeLabel)} &rarr;</span>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className={`hidden whitespace-nowrap rounded-control px-3 py-2 text-small transition-colors duration-base sm:inline-block ${
                  solid ? 'text-muted hover:text-ink' : 'text-cream/80 hover:text-cream'
                }`}
              >
                {t('Sign in')}
              </Link>
              <Link href="/signup" className={`hidden sm:inline-flex ${ctaCls}`}>
                <span data-nl="nav-cta">{t('Get Started')} &rarr;</span>
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            className={`-mr-2 flex h-11 w-11 items-center justify-center rounded-control transition-colors duration-base xl:hidden ${
              solid ? 'text-ink hover:bg-sunk' : 'text-gold-soft hover:text-cream'
            }`}
            aria-label={mobileMenuOpen ? t('Close navigation menu') : t('Open navigation menu')}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>
    </header>

      {/* Outside <header>: its backdrop blur would otherwise become the containing block for this fixed panel. */}
      {mobileMenuOpen && (
        <div
          id="mobile-menu"
          className="nl-fade-in fixed inset-x-0 bottom-0 top-[72px] z-50 flex flex-col justify-between overflow-y-auto bg-paper px-5 pb-8 pt-2 sm:px-8 xl:hidden"
        >
          <ul className="mx-auto w-full max-w-prose">
            {NAV_ITEMS.map((item, i) => {
              const active = isActive(item);
              return (
                <li key={item.label} className="border-b border-line">
                  <a
                    href={hrefFor(item)}
                    onClick={(e) => {
                      goToSection(e, item);
                      close();
                    }}
                    aria-current={active ? 'true' : undefined}
                    className={`flex min-h-[56px] items-baseline gap-4 py-3 font-display text-[24px] transition-colors duration-base ${
                      active ? 'text-bronze-deep' : 'text-ink hover:text-bronze-deep'
                    }`}
                  >
                    <span aria-hidden className="w-6 shrink-0 font-mono text-caption text-bronze-deep">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    {t(item.label)}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="mx-auto mt-8 flex w-full max-w-prose flex-col gap-3">
            {dashboardHref ? (
              <Link href={dashboardHref} onClick={close} className={buttonClass({ variant: 'primary', size: 'lg', full: true })}>
                {t(homeLabel)}
              </Link>
            ) : (
              <>
                <Link href="/signup" onClick={close} className={buttonClass({ variant: 'primary', size: 'lg', full: true })}>
                  {t('Get Started')}
                </Link>
                <Link href="/login" onClick={close} className={buttonClass({ variant: 'secondary', size: 'lg', full: true })}>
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
