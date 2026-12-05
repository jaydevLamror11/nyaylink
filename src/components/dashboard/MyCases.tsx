'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Briefcase, Check, Circle } from 'lucide-react';
import { api, USE_REAL_AUTH, type ClientBooking, type VaultDocument } from '@/lib/api';
import { watchPitchBookings } from '@/lib/api/mock';
import { pitchRole } from '@/lib/api/pitch-demo';
import { aiApi, type SavedConversation } from '@/lib/api/ai';
import { CONSULTATION_MODES } from '@/lib/constants/practice-areas';
import { istDateTime } from '@/lib/booking/ist';
import { useLocale, useT } from '@/lib/i18n/locale';
import { toast } from '@/components/auth/toast';
import { BookingStatusBadge } from '@/components/booking/BookingStatusBadge';
import { EmptyState } from '@/components/primitives/EmptyState';
import { Notice } from '@/components/primitives/Notice';
import { SkeletonRows } from '@/components/primitives/Skeleton';
import { buttonClass, linkCls, panelCls } from '@/components/primitives/styles';

/** The client's consultation requests, with the case summary and per-case document sharing. */
export function MyCases() {
  const t = useT();
  const [bookings, setBookings] = useState<ClientBooking[] | null>(null);
  const [docs, setDocs] = useState<VaultDocument[]>([]);
  const [failed, setFailed] = useState(false);
  const [savedChats, setSavedChats] = useState<SavedConversation[]>([]);
  const [savedFailed, setSavedFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    if (USE_REAL_AUTH && !pitchRole()) aiApi.listSaved().then((chats) => { setSavedChats(chats); setSavedFailed(false); }).catch(() => setSavedFailed(true));
    Promise.all([api.listMyBookings(), api.listDocuments().catch(() => [] as VaultDocument[])])
      .then(([b, d]) => {
        setBookings(b);
        setDocs(d);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    load();
    return watchPitchBookings('bookings', load);
  }, [load]);

  const replaceDoc = (next: VaultDocument) => setDocs((cur) => cur.map((d) => (d.id === next.id ? next : d)));

  return (
    <section id="my-cases" className="mt-6 scroll-mt-24" aria-labelledby="cases-h">
      <h2 id="cases-h" className="mb-4 font-display text-h3 font-medium">{t('My cases')}</h2>
      {savedFailed && <Notice tone="warning" className="mb-4">{t.opt('Saved conversations could not be loaded.')} <button type="button" className="underline" onClick={load}>{t('Try again')}</button></Notice>}
      {savedChats.length > 0 && <div className="mb-6 space-y-3">
        <h3 className="font-display text-lead">{t.opt('Saved AI conversations')}</h3>
        {savedChats.map((chat) => <article key={chat.id} className={`${panelCls} flex flex-wrap items-center justify-between gap-4 p-4`}>
          <Link href={`/ask?lang=${encodeURIComponent(chat.language)}&consultation=${chat.id}`} className={linkCls}>{chat.summary || t('Ask a question')}</Link>
          <button type="button" className={buttonClass({ variant: 'quiet', size: 'sm' })} onClick={async () => {
            try { await aiApi.deleteConversation(chat.id); setSavedChats((current) => current.filter((item) => item.id !== chat.id)); }
            catch { toast(t('Something went wrong. Please try again.')); }
          }}>{t.opt('Delete conversation')}</button>
        </article>)}
      </div>}
      {failed ? (
        <Notice tone="danger" title={t('Your cases could not be loaded.')}>
          <button type="button" onClick={load} className="mt-2 underline underline-offset-4">{t('Try again')}</button>
        </Notice>
      ) : bookings === null ? (
        <SkeletonRows rows={2} label={t('Loading')} />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={t('No cases yet')}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/ask" className={buttonClass({ size: 'md' })}>{t('Ask a question')}</Link>
              <Link href="/discover" className={buttonClass({ variant: 'secondary', size: 'md' })}>{t('Find an advocate')}</Link>
            </div>
          }
        >
          {t('When you request a consultation it appears here, with its status and the documents you share.')}
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {bookings.map((b) => (
            <CaseCard key={b.id} booking={b} docs={docs} onDoc={replaceDoc} />
          ))}
        </ul>
      )}
    </section>
  );
}

function CaseCard({ booking: b, docs, onDoc }: { booking: ClientBooking; docs: VaultDocument[]; onDoc: (d: VaultDocument) => void }) {
  const t = useT();
  const { locale } = useLocale();
  const [busyId, setBusyId] = useState<string | null>(null);
  const busy = useRef(false);
  const canShare = !!b.leadId && b.status !== 'declined' && b.status !== 'cancelled';
  const mode = t(CONSULTATION_MODES.find((c) => c.id === b.mode)?.label ?? b.mode);

  const toggle = async (doc: VaultDocument, shared: boolean) => {
    if (busy.current || !b.leadId) return;
    busy.current = true;
    setBusyId(doc.id);
    try {
      onDoc(shared ? await api.unshareDocument(doc.id, b.leadId) : await api.shareDocument(doc.id, b.leadId));
    } catch {
      toast(t('Something went wrong. Please try again.'));
    } finally {
      busy.current = false;
      setBusyId(null);
    }
  };

  return (
    <li>
      <article aria-label={t('Consultation request')} className={`${panelCls} p-5 sm:p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-h3 font-medium">
              <Link href={`/lawyers/${encodeURIComponent(b.advocateSlug)}`} className="underline-offset-4 hover:text-bronze-deep hover:underline">{t.opt(b.advocateName)}</Link>
            </h3>
            <p className="mt-1 text-small text-muted">{istDateTime(b.slotStart, locale)} · {mode}</p>
          </div>
          <BookingStatusBadge status={b.status} />
        </div>

        {b.status === 'requested' && <p className="mt-3 text-small text-muted">{t('Waiting for the advocate to confirm the slot.')}</p>}
        {b.status === 'declined' && (
          <p className="mt-3 text-small text-muted">
            {t('The advocate could not take this request.')}{b.declineReason ? ` ${b.declineReason}` : ''}{' '}
            <Link href={`/lawyers/${encodeURIComponent(b.advocateSlug)}`} className={linkCls}>{t('Choose another time')}</Link>
          </p>
        )}

        {b.intake && (
          <div className="mt-4 border-t border-line-soft pt-4">
            <p className="text-caption text-muted">{t('Case summary you shared')}</p>
            <p className="mt-1 text-small text-ink-soft">{b.intake.summary}</p>
            {b.intake.documentChecklist.length > 0 && (
              <>
                <p className="mt-3 text-caption text-muted">{t('Document checklist')}</p>
                <ul className="mt-1.5 space-y-1 text-small">
                  {b.intake.documentChecklist.map((c) => (
                    <li key={c.label} className="flex items-start gap-2">
                      {c.done ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-label={t('Ready')} /> : <Circle className="mt-1 h-3 w-3 shrink-0 text-muted" aria-label={t('Not yet')} />}
                      <span>{c.label}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}

        {canShare && (
          <div className="mt-4 border-t border-line-soft pt-4">
            <p className="text-caption text-muted">{t('Your documents')}</p>
            {docs.length === 0 ? (
              <p className="mt-1 text-small text-muted">
                {t('You have no documents yet.')}{' '}
                <Link href="/account/documents" className={linkCls}>{t('Add documents')}</Link>
              </p>
            ) : (
              <>
                <p className="mt-1 text-caption text-muted">{t('A shared document is visible to this advocate only, and only after they confirm the request.')}</p>
                <ul className="mt-2 divide-y divide-line-soft">
                  {docs.map((d) => {
                    const shared = !!d.sharedWith?.includes(b.leadId!);
                    return (
                      <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                        <span className="min-w-0 truncate text-small">{d.name}</span>
                        <button
                          type="button"
                          onClick={() => toggle(d, shared)}
                          disabled={busyId !== null}
                          className={buttonClass({ variant: shared ? 'quiet' : 'secondary', size: 'sm' })}
                        >
                          {shared ? t('Stop sharing') : t('Share with this advocate')}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        )}
      </article>
    </li>
  );
}
