'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import {
  CalendarDays,
  FolderLock,
  Home,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Search,
  Clock,
  Folder,
  Bell,
  Settings,
} from 'lucide-react';
import { api, type AppRole } from '@/lib/api';
import { useSession } from '@/lib/auth/use-session';
import { Toaster } from '@/components/auth/toast';
import { LanguageToggle } from '@/components/LanguageToggle';
import { useT } from '@/lib/i18n/locale';
import { N } from '@/lib/i18n/translate';
import { BrandLogo } from '@/components/BrandLogo';

interface NavLink {
  href: string;
  label: string;
  icon: typeof Home;
  exact?: boolean;
}

const NAV: Record<AppRole, { main: NavLink[]; more: NavLink[] }> = {
  advocate: {
    main: [
      { href: '/dashboard', label: N('Overview'), icon: LayoutDashboard, exact: true },
      { href: '/dashboard#leads', label: N('Enquiries'), icon: MessageSquareText },
      { href: '/dashboard/calendar', label: N('Calendar'), icon: CalendarDays },
      { href: '/dashboard#cases', label: N('Cases'), icon: Folder },
      { href: '/dashboard/documents', label: N('Document vault'), icon: FolderLock },
      { href: '/dashboard#availability', label: N('Availability'), icon: Clock },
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
      { href: '/my-cases', label: N('Cases'), icon: Folder },
      { href: '/account/documents', label: N('Document vault'), icon: FolderLock },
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
    .toUpperCase() || 'AD';

export function DashboardFrame({ role, children }: { role: AppRole; children: ReactNode }) {
  const t = useT();
  const session = useSession();
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const signOut = async () => {
    setSigningOut(true);
    await api.signOut();
    window.location.assign('/');
  };

  const isActive = (l: NavLink) =>
    l.exact ? pathname === l.href : pathname === l.href || pathname.startsWith(`${l.href}/`);

  const renderLink = (l: NavLink) => {
    const active = isActive(l);
    return (
      <Link
        key={l.href + l.label}
        href={l.href}
        aria-current={active ? 'page' : undefined}
        className={`flex min-h-11 items-center gap-3 rounded-control px-3.5 py-2.5 text-small transition-colors duration-base ${
          active
            ? 'bg-sage font-medium text-forest shadow-xs'
            : 'text-ink-soft hover:bg-sunk hover:text-forest'
        }`}
      >
        <l.icon className={`h-[18px] w-[18px] ${active ? 'text-forest' : 'text-muted'}`} strokeWidth={active ? 2 : 1.7} aria-hidden />
        <span>{t(l.label)}</span>
      </Link>
    );
  };

  const tabs = [...NAV[role].main, ...NAV[role].more.filter((l) => l.href !== '/')];

  // Derive breadcrumb title
  const currentNav = NAV[role].main.find((l) => isActive(l))?.label ?? 'Overview';

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col xl:flex-row">
      {/* =========================================================================
          LEFT SIDEBAR NAVIGATION (Matching Mockup 3)
          ========================================================================= */}
      <aside className="hidden xl:flex w-[230px] shrink-0 border-r border-line bg-paper flex-col justify-between p-6">
        <div>
          {/* Logo */}
          <div className="mb-8">
            <BrandLogo size="md" />
          </div>

          {/* Navigation links */}
          <nav aria-label={t('Workspace navigation')} className="space-y-1.5">
            {NAV[role].main.map((l) => renderLink(l))}
          </nav>
        </div>

        {/* Bottom items: Settings & Advocate Monogram */}
        <div className="flex flex-col space-y-3 border-t border-line pt-5">
          <Link
            href={role === 'advocate' ? '/dashboard#profile' : '/account'}
            className="flex items-center gap-3 rounded-control px-3 py-2 text-small text-muted hover:text-forest transition-colors"
          >
            <Settings className="h-4 w-4" />
            <span>{t('Settings')}</span>
          </Link>

          <div className="flex items-center justify-between pt-2 border-t border-line-soft">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage font-display text-caption font-medium text-forest"
              >
                {initials(session?.name)}
              </span>
              <span className="truncate text-small font-medium text-ink">
                {session?.name ? session.name.split(' ')[0] : 'Advocate'}
              </span>
            </div>

            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              title={t('Sign out')}
              aria-label={t('Sign out')}
              className="text-muted hover:text-danger p-1 rounded-sm transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* =========================================================================
          MAIN WORKSPACE AREA
          ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar Matching Mockup 3 */}
        <header className="sticky top-0 z-30 h-16 border-b border-line bg-paper/95 px-5 sm:px-8 backdrop-blur-md flex items-center justify-between gap-4">
          {/* Mobile brand link */}
          <div className="flex items-center gap-3 xl:hidden">
            <BrandLogo size="sm" />
          </div>

          {/* Breadcrumb path on desktop */}
          <div className="hidden xl:flex items-center gap-2 text-small text-muted">
            <span>{role === 'advocate' ? t('Workspace') : t('Account')}</span>
            <span>/</span>
            <span className="font-medium text-forest">{t(currentNav)}</span>
          </div>

          {/* Right Tools: Search input, Notification Bell, Language Toggle */}
          <div className="flex items-center gap-3">
            {/* Search Pill Input */}
            <div className="relative hidden sm:block w-64 lg:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('Search your workspace')}
                className="h-10 w-full rounded-full border border-line bg-raised pl-9 pr-4 text-small text-ink placeholder:text-muted focus:border-forest focus:outline-none transition-colors"
              />
            </div>

            {/* Notification Bell */}
            <button
              type="button"
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-sunk hover:text-forest transition-colors"
              aria-label={t('Notifications')}
            >
              <Bell className="h-5 w-5" />
              <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-brass" />
            </button>

            <LanguageToggle />

            {/* Mobile Sign out */}
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="flex xl:hidden h-10 items-center gap-1.5 rounded-control border border-line-strong px-2.5 text-caption text-ink hover:border-forest"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="sr-only">{t('Sign out')}</span>
            </button>
          </div>
        </header>

        {/* Workspace Main Content */}
        <main id="main-content" className="flex-1 p-5 sm:p-8 xl:p-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label={t('Dashboard navigation')}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-raised/98 pb-[env(safe-area-inset-bottom)] shadow-bar backdrop-blur-md xl:hidden"
      >
        <ul className="mx-auto flex max-w-xl">
          {tabs.slice(0, 5).map((l) => {
            const active = isActive(l);
            return (
              <li key={l.href + l.label} className="min-w-0 flex-1">
                <Link
                  href={l.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex h-16 flex-col items-center justify-center gap-1 px-1 text-caption leading-none transition-colors ${
                    active ? 'text-forest font-medium' : 'text-muted active:bg-sunk'
                  }`}
                >
                  <l.icon className="h-5 w-5" strokeWidth={active ? 2 : 1.6} aria-hidden />
                  <span className="max-w-full truncate">{t(l.label)}</span>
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
