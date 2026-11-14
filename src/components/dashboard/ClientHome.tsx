'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { MessageSquareText, Search } from 'lucide-react';
import { api, USE_MOCKS, type AdvocateProfile, type ClientProfile } from '@/lib/api';
import { languageLabel } from '@/lib/language-options';
import { formatLongDay, nowWall } from '@/lib/calendar/dates';
import { useSession } from '@/lib/auth/use-session';
import { useLocale, useT } from '@/lib/i18n/locale';
import { MyCases } from './MyCases';
import { Skeleton } from '@/components/primitives/Skeleton';
import { buttonClass, panelCls } from '@/components/primitives/styles';
import { DashboardFrame } from './DashboardFrame';

const isClient = (p: AdvocateProfile | ClientProfile | null): p is ClientProfile => !!p && !('enrollmentNumber' in p);

export function ClientHome() {
  const t = useT();
  const { locale } = useLocale();
  const [profile, setProfile] = useState<ClientProfile | null | undefined>(undefined);
  const session = useSession();

  useEffect(() => {
    api.getProfile().then((p) => setProfile(isClient(p) ? p : null)).catch(() => setProfile(null));
  }, []);

  const now = nowWall();
  const firstName = session?.name?.trim().split(/\s+/)[0];
  const greetingName = firstName && firstName.toLowerCase() !== 'nyaylink' ? firstName : undefined;

  return (
    <DashboardFrame role="client">
      <div>
        <h1 className="font-display text-h1 font-medium">
          {session === undefined ? <Skeleton className="inline-block h-9 w-60 align-middle" /> : greetingName ? t('Welcome, {name}', { name: greetingName }) : t('Welcome')}
        </h1>
        <p className="mt-2 text-small text-muted">{formatLongDay(now, locale)}</p>
      </div>

      {/* Quick actions */}
      <section aria-label={t('Quick actions')} className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Link href="/ask" className={buttonClass({ size: 'md' })}>
          <MessageSquareText className="h-4 w-4" aria-hidden />
          {t('Ask a question')}
        </Link>
        <Link href="/discover" className={buttonClass({ variant: 'secondary', size: 'md' })}>
          <Search className="h-4 w-4" aria-hidden />
          {t('Find an advocate')}
        </Link>
      </section>

      <MyCases />

      <section id="settings" className={`${panelCls} mt-6 scroll-mt-24 p-5 sm:p-6`} aria-labelledby="det-h">
        <p className="mb-2 text-small text-muted">{t('Settings')}</p>
        <h2 id="det-h" className="font-display text-h3 font-medium">{t('Your details')}</h2>
        {profile === undefined ? (
          <div className="mt-5 space-y-3">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-5" />)}
          </div>
        ) : profile === null ? (
          <p className="mt-4 text-small text-muted">{t('No client profile is stored on this device.')}</p>
        ) : (
          <dl className="mt-5 space-y-3 text-small">
            <div className="flex justify-between gap-4"><dt className="text-muted">{t('Name')}</dt><dd>{profile.name}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">{t('Mobile')}</dt><dd className="font-mono text-caption">{profile.phone}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted">{t('Language')}</dt><dd lang={profile.language}>{languageLabel(profile.language)}</dd></div>
          </dl>
        )}
        {USE_MOCKS && (
          <p className="mt-5 border-t border-line-soft pt-4 text-caption text-muted">
            {t('Demo mode: your details and calendar are stored in this browser only.')}
          </p>
        )}
      </section>
    </DashboardFrame>
  );
}
