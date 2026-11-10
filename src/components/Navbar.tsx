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
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(null, '', `#${item.section}`);
    setMobileMenuOpen(false);
  };

  const isActive = (item: NavItem) =>
    onHome ? item.section === activeSection : !!item.path && item.path !== '/' && pathname.startsWith(item.path);

  // On the home page the bar floats over the hero until the page scrolls; elsewhere it is always solid.
  const solid = scrolled || mobileMenuOpen || !onHome;

  return (
    <header
      className={`${onHome ? 'fixed' : 'sticky'} inset-x-0 top-0 z-40 border-b transition-colors duration-300 ${
        solid
          ? 'border-[rgba(201,164,106,0.18)] bg-[#141210]/95 backdrop-blur-md'
          : 'border-[rgba(201,164,106,0.15)] bg-transparent'
      }`}
    >
      <nav
        aria-label={t('Primary')}
        className="mx-auto flex h-[76px] w-full max-w-[1600px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-[6vw]"
      >
        <Link
          href="/"
          className="flex shrink-0 items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A]"
        >
          <span className="relative block aspect-[40/46] w-[34px] shrink-0 sm:w-[38px]">
            <Image src="/logo.svg" alt="" fill priority className="object-contain" />
          </span>
          <span
            data-nl="nav-logo"
            className="pt-0.5 font-playfair text-[clamp(24px,2.2vw,36px)] font-medium leading-none text-[#E9CFA0]"
          >
            NyayLink
          </span>
        </Link>

        <ul data-nl="nav-links" className="hidden items-center gap-[clamp(20px,2.2vw,40px)] xl:flex">
          {NAV_ITEMS.map((item) => (
            <li key={item.label}>
              <a
                href={hrefFor(item)}
                onClick={(e) => goToSection(e, item)}
                aria-current={isActive(item) ? 'true' : undefined}
                className={`py-1 text-[15px] transition-colors duration-200 ${
                  isActive(item)
                    ? 'text-[#F3EDE2] underline decoration-2 decoration-[#C9A46A] underline-offset-[14px]'
                    : 'text-[#F3EDE2]/80 hover:text-[#F3EDE2]'
                }`}
              >
                {t(item.label)}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <LanguageToggle tone="dark" />
          {dashboardHref ? (
            <Link
              href={dashboardHref}
              className="hidden rounded-full border border-[#C9A46A] px-5 py-2.5 text-[14.5px] text-[#E9CFA0] transition-all duration-200 hover:bg-[#C9A46A] hover:text-[#141210] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A] sm:inline-block"
            >
              <span data-nl="nav-cta">{t('My dashboard')} &rarr;</span>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden px-2 py-2 text-[14.5px] text-[#F3EDE2]/80 transition-colors hover:text-[#F3EDE2] sm:inline-block"
              >
                {t('Sign in')}
              </Link>
              <Link
                href="/signup"
                className="hidden rounded-full border border-[#C9A46A] px-5 py-2.5 text-[14.5px] text-[#E9CFA0] transition-all duration-200 hover:bg-[#C9A46A] hover:text-[#141210] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A] sm:inline-block"
              >
                <span data-nl="nav-cta">{t('Get Started')} &rarr;</span>
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="-mr-2 p-2 text-[#E9CFA0] transition-colors hover:text-[#F3EDE2] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C9A46A] xl:hidden"
            aria-label={mobileMenuOpen ? t('Close navigation menu') : t('Open navigation menu')}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      {mobileMenuOpen && (
        <div
          id="mobile-menu"
          className="fixed inset-x-0 bottom-0 top-[76px] z-50 flex flex-col justify-between overflow-y-auto bg-[#141210] p-6 sm:p-8 xl:hidden"
        >
          <ul className="flex flex-col">
            {NAV_ITEMS.map((item) => (
              <li key={item.label} className="border-b border-[rgba(201,164,106,0.12)]">
                <a
                  href={hrefFor(item)}
                  onClick={(e) => goToSection(e, item)}
                  aria-current={isActive(item) ? 'true' : undefined}
                  className={`block py-4 font-playfair text-[24px] ${
                    isActive(item) ? 'text-[#C9A46A]' : 'text-[#F3EDE2]'
                  }`}
                >
                  {t(item.label)}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-3 pt-8">
            {dashboardHref ? (
              <Link
                href={dashboardHref}
                onClick={() => setMobileMenuOpen(false)}
                className="w-full rounded-lg bg-[#C9A46A] py-3.5 text-center text-[15px] font-medium text-[#141210] transition-colors hover:bg-[#D4B47E]"
              >
                {t('My dashboard')}
              </Link>
            ) : (
              <>
                <Link
                  href="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full rounded-lg bg-[#C9A46A] py-3.5 text-center text-[15px] font-medium text-[#141210] transition-colors hover:bg-[#D4B47E]"
                >
                  {t('Get Started')}
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full rounded-lg border border-[rgba(243,237,226,0.16)] py-3.5 text-center text-[15px] text-[#F3EDE2] transition-colors hover:border-[#C9A46A]"
                >
                  {t('Sign in')}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
