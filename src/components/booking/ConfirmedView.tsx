'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { api, type BookingConfirmation, type BookingCreated, type Session } from '@/lib/api';
import { CONSULTATION_MODES } from '@/lib/constants/practice-areas';
import { istDateTime } from '@/lib/booking/ist';
import { loadConfirmed } from '@/lib/booking/intake';
import { useLocale, useT } from '@/lib/i18n/locale';
import { Navbar } from '@/components/Navbar';
import { SiteFooter } from '@/components/SiteFooter';
import { BookingStatusBadge } from './BookingStatusBadge';
import { buttonClass, linkCls, panelCls } from '@/components/primitives/styles';

/** What the page can show. `booking.summaryShared` is only known on the device that made the booking. */
type Shown = { booking: Omit<BookingCreated, 'leadId' | 'summaryShared'> & { summaryShared?: boolean }; documents: string[] };
type Found = Shown | 'missing' | null;

/** What a visitor sees after sending a consultation request. */
export function ConfirmedView({ bookingId, initial }: { bookingId: string; initial?: BookingConfirmation }) {
  const t = useT();
  const { locale } = useLocale();
  const [found, setFound] = useState<Found>(null);
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    (async () => {
      const s = await api.getSession().catch(() => null);
      if (!alive) return;
      setSession(s);
      // The "documents to gather" list and the "summary shared" flag come only from this device's sessionStorage,
      // saved when the booking was made. The server never returns them on the confirmation endpoint.
      const stored = loadConfirmed(bookingId);
      if (initial) {
        // The server vouched for this link: show its slot, advocate, mode and status (they may have changed since).
        setFound({ booking: { ...initial, summaryShared: stored?.booking.summaryShared }, documents: stored?.documents ?? [] });
      } else {
        setFound(stored ?? 'missing');
      }
    })();
    return () => {
      alive = false;
    };
  }, [bookingId, initial]);

  const modeLabel = (m: string) => t(CONSULTATION_MODES.find((c) => c.id === m)?.label ?? m);
  const ready = found !== null && session !== undefined;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-paper text-ink">
      <Navbar />
      <main id="main-content" className="mx-auto w-full max-w-prose flex-1 px-5 py-12 sm:px-8 sm:py-16">
        {!ready ? (
          <div role="status" aria-label={t('Loading')} className="h-64" />
        ) : (
          <>
            <div className="flex items-start gap-4">
              <CheckCircle2 className="mt-1.5 h-8 w-8 shrink-0 text-success" strokeWidth={1.6} aria-hidden />
              <div>
                <h1 className="font-display text-forest text-h1 font-medium">{t('Consultation requested')}</h1>
                <p className="mt-2 text-lead text-ink-soft">{t('The advocate will review your request and confirm the slot.')}</p>
              </div>
            </div>

            {found === 'missing' ? (
              <p className="mt-8 text-small text-muted">{t('The details of this request are not available on this device.')}</p>
            ) : (
              <>
                <section aria-labelledby="sum-h" className={`${panelCls} mt-8 p-5 sm:p-6`}>
                  <h2 id="sum-h" className="font-display text-h3 font-medium">{t('Summary')}</h2>
                  <dl className="mt-4 space-y-3 text-small">
                    <div className="flex justify-between gap-6">
                      <dt className="text-muted">{t('Advocate')}</dt>
                      <dd className="text-right">
                        <Link href={`/lawyers/${encodeURIComponent(found.booking.lawyerSlug)}`} className={linkCls}>{t.opt(found.booking.lawyerName)}</Link>
                      </dd>
                    </div>
                    <div className="flex justify-between gap-6"><dt className="text-muted">{t('When')}</dt><dd className="text-right">{istDateTime(found.booking.slotStart, locale)}</dd></div>
                    <div className="flex justify-between gap-6"><dt className="text-muted">{t('Mode')}</dt><dd className="text-right">{modeLabel(found.booking.mode)}</dd></div>
                    <div className="flex justify-between gap-6"><dt className="text-muted">{t('Status')}</dt><dd className="text-right"><BookingStatusBadge status={found.booking.status} /></dd></div>
                    {found.booking.summaryShared !== undefined && (
                      <div className="flex justify-between gap-6"><dt className="text-muted">{t('Case summary shared')}</dt><dd className="text-right">{found.booking.summaryShared ? t('Yes') : t('No')}</dd></div>
                    )}
                  </dl>
                </section>

                {found.booking.summaryShared && found.documents.length > 0 && (
                  <section aria-labelledby="docs-h" className="mt-8">
                    <h2 id="docs-h" className="font-display text-h3 font-medium">{t('Documents to gather')}</h2>
                    <p className="mt-1 text-small text-muted">{t('Having these ready will make the consultation more useful.')}</p>
                    <ul className="mt-3 list-disc space-y-1.5 pl-5 text-small">
                      {found.documents.map((d) => <li key={d}>{d}</li>)}
                    </ul>
                  </section>
                )}
              </>
            )}

            <div className="mt-10 border-t border-line pt-6 text-small">
              {session?.role === 'client' ? (
                <Link href="/account#my-cases" className={buttonClass({ size: 'md' })}>{t('View in My cases')}</Link>
              ) : session ? null : (
                <p className="text-muted">
                  <Link href="/login?next=/account" className={linkCls}>{t('Sign in with the same phone number to track this request')}</Link>
                </p>
              )}
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
