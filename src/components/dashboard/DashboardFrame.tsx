'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { CalendarDays, FolderLock, Home, LayoutDashboard, LogOut, MessageSquareText, Search } from 'lucide-react';
import { api, type AppRole } from '@/lib/api';
import { useSession } from '@/lib/auth/use-session';
import { Toaster } from '@/components/auth/toast';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useT } from '@/lib/i18n/locale';
import { N } from '@/lib/i18n/translate';

interface NavLink {
  href: string;
  label: string;
  icon: typeof Home;
  /** Match nested paths too (e.g. /dashboard/calendar). */
  exact?: boolean;
}

const NAV: Record<AppRole, { main: NavLink[]; more: NavLink[] }> = {
  advocate: {
    main: [
      { href: '/dashboard', label: N('Overview'), icon: LayoutDashboard, exact: true },
      { href: '/dashboard/calendar', label: N('Calendar'), icon: CalendarDays },
      { href: '/dashboard/documents', label: N('Documents'), icon: FolderLock },
    ],
    more: [
      { href: '/discover', label: N('Directory'), icon: Search },
      { href: '/', label: N('Home'), icon: Home, exact: true },
    ],
  },
  client: {
    main: [
      { href: '/account', label: N('Overview'), icon: LayoutDashboard, exact: true },
      { href: '/account/calendar', label: N('Calendar'), icon: CalendarDays },
      { href: '/account/documents', label: N('Documents'), icon: FolderLock },
    ],
    more: [
      { href: '/ask', label: N('Ask a question'), icon: MessageSquareText },
      { href: '/discover', label: N('Find an advocate'), icon: Search },
      { href: '/', label: N('Home'), icon: Home, exact: true },
    ],
  },
};

const initials = (name?: string) =>
  (name ?? '')
    .replace(/^(adv\.?|advocate)\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'N';

export function DashboardFrame({ role, children }: { role: AppRole; children: ReactNode }) {
  const t = useT();
  const session = useSession();
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);

  const signOut = async () => {
    setSigningOut(true);
    await api.signOut();
    // Full navigation so the role guard's signed-out redirect to /login does not win.
    window.location.assign('/');
  };

  const isActive = (l: NavLink) => (l.exact ? pathname === l.href : pathname === l.href || pathname.startsWith(`${l.href}/`));
  const renderLink = (l: NavLink, muted = false) => {
    const active = isActive(l);
    return (
      <Link
        key={l.href + l.label}
        href={l.href}
        aria-current={active ? 'page' : undefined}
        className={`relative flex min-h-11 items-center gap-2.5 rounded-control px-3 py-2.5 text-small transition-colors ${
          active
            ? 'bg-bronze/10 font-medium text-bronze-deep'
            : muted
              ? 'text-muted hover:bg-sunk hover:text-ink'
              : 'text-ink hover:bg-sunk'
        }`}
      >
        {active && <span aria-hidden className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-bronze" />}
        <l.icon className="h-[17px] w-[17px]" strokeWidth={active ? 2 : 1.7} aria-hidden />
        {t(l.label)}
      </Link>
    );
  };
  // Phones: the three or four most-used destinations live in a bottom bar within thumb reach.
  const tabs = [...NAV[role].main, ...NAV[role].more.filter((l) => l.href !== '/')];

  return (
    <div className="min-h-[100dvh] bg-paper text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-md before:absolute before:inset-x-0 before:top-0 before:h-[2px] before:bg-gradient-to-r before:from-transparent before:via-bronze/60 before:to-transparent">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5 rounded-control">
            <Image src="/logo-dark.svg" alt="" width={24} height={28} />
            <span className="font-display text-h3 font-medium">NyayLink</span>
            <span className="hidden rounded-full border border-bronze/40 px-2.5 py-0.5 font-mono text-[0.6875rem] uppercase tracking-[0.14em] text-bronze-deep sm:inline">
              {role === 'advocate' ? t('Advocate') : t('Client')}
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <LanguageToggle />
            <div className="flex items-center gap-2.5">
              <span aria-hidden className="hidden h-8 w-8 sm:flex items-center justify-center rounded-full border border-bronze/40 bg-bronze/10 text-caption text-bronze-deep">
                {initials(session?.name)}
              </span>
              <span className="hidden max-w-[160px] truncate text-small text-ink sm:block">{session?.name}</span>
            </div>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-control border border-line-strong px-3 text-caption text-ink transition-colors hover:border-bronze disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden />
              <span className="hidden sm:inline">{signingOut ? t('Signing out') : t('Sign out')}</span>
              <span className="sr-only sm:hidden">{t('Sign out')}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 pb-[calc(88px+env(safe-area-inset-bottom))] pt-5 sm:px-8 lg:grid lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-10 lg:pb-10 lg:pt-10">
        <nav aria-label={t('Dashboard')} className="hidden lg:sticky lg:top-24 lg:flex lg:flex-col lg:gap-1 lg:self-start">
          <p aria-hidden className="nl-eyebrow mb-3 px-3">{t('Dashboard')}</p>
          {NAV[role].main.map((l) => renderLink(l))}
          <span aria-hidden className="mx-3 my-3 h-px bg-line-soft" />
          {NAV[role].more.map((l) => renderLink(l, true))}
        </nav>
        <main id="main-content" className="min-w-0">
          {children}
          <p className="mt-10 text-caption text-muted">{t('General information, not legal advice.')}</p>
        </main>
      </div>
      <nav
        aria-label={t('Dashboard')}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-raised/97 pb-[env(safe-area-inset-bottom)] shadow-bar backdrop-blur-md lg:hidden"
      >
        <ul className="mx-auto flex max-w-xl">
          {tabs.map((l) => {
            const active = isActive(l);
            return (
              <li key={l.href + l.label} className="min-w-0 flex-1">
                <Link
                  href={l.href}
                  aria-current={active ? 'page' : undefined}
                  className={`relative flex h-16 flex-col items-center justify-center gap-1 px-1 text-caption leading-none transition-colors ${
                    active ? 'text-bronze-deep' : 'text-muted active:bg-sunk'
                  }`}
                >
                  {active && <span aria-hidden className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-bronze" />}
                  <l.icon className="h-6 w-6" strokeWidth={active ? 2 : 1.6} aria-hidden />
                  <span className="max-w-full truncate">{t(l.label === 'Ask a question' ? 'Ask' : l.label === 'Find an advocate' ? 'Find' : l.label)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <Toaster />
    </div>
  );
}
