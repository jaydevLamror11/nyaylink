'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, FileText, Phone } from 'lucide-react';
import { api, type Lead, type VaultDocument } from '@/lib/api';
import { watchPitchBookings } from '@/lib/api/mock';
import { useSession } from '@/lib/auth/use-session';
import { CONSULTATION_MODES, practiceAreaLabel } from '@/lib/constants/practice-areas';
import { useLocale, useT } from '@/lib/i18n/locale';
import { downloadName, formatBytes } from '@/lib/vault/files';
import { Button } from '@/components/primitives/Button';
import { Notice } from '@/components/primitives/Notice';
import { SkeletonRows } from '@/components/primitives/Skeleton';
import { fieldCls, panelCls } from '@/components/primitives/styles';
import { useErrorText } from '@/lib/i18n/use-error-text';

const slotFormat = (iso: string, hi: boolean) =>
  new Intl.DateTimeFormat(hi ? 'hi-IN' : 'en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata',
  }).format(new Date(iso));

/** Consultation requests (leads) for the signed-in advocate: accept, decline, checklist and shared client files. */
export function LeadsPanel({ pendingOnly, focusedLeadId }: { pendingOnly: boolean; focusedLeadId?: string }) {
  const t = useT();
  const session = useSession();

  return (
    <section id="consultation-requests" className={`${panelCls} scroll-mt-20 p-5 sm:p-6`} aria-labelledby="leads-h">
      <h2 id="leads-h" className="font-display text-h3 font-medium">{t('Consultation requests')}</h2>
      <div className="mt-5 space-y-4">
        {session?.role === 'advocate' ? (
          <LeadQueue key={`${session.userId}:${pendingOnly}`} pendingOnly={pendingOnly} focusedLeadId={focusedLeadId} />
        ) : (
          <SkeletonRows rows={2} label={t('Loading')} />
        )}
      </div>
    </section>
  );
}

function LeadQueue({ pendingOnly, focusedLeadId }: { pendingOnly: boolean; focusedLeadId?: string }) {
  const t = useT();
  const errorText = useErrorText();
  const { locale } = useLocale();
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      api.listLeads(pendingOnly ? 'new' : undefined).then((items) => {
        if (active) {
          setLeads(items);
          setFailure(null);
        }
      }).catch((error: unknown) => {
        if (active) setFailure({ error });
      });
    };
    load();
    const stop = watchPitchBookings('leads', load);
    return () => {
      active = false;
      stop();
    };
  }, [pendingOnly]);

  const replace = (lead: Lead) => setLeads((prev) => {
    if (pendingOnly && lead.status !== 'new') return (prev ?? []).filter((item) => item.id !== lead.id);
    return (prev ?? []).map((item) => (item.id === lead.id ? lead : item));
  });
  const open = (leads ?? []).filter((l) => l.status !== 'declined');

  return (
    <>
      {problem && <Notice tone="danger" role="alert">{problem}</Notice>}
      {failure ? (
        <Notice tone="danger">{errorText(failure.error, t('Your requests could not be loaded.'))}</Notice>
      ) : leads === null ? (
        <SkeletonRows rows={2} label={t('Loading')} />
      ) : open.length === 0 ? (
        <p className="text-small text-muted" role="status">
          {pendingOnly ? t('No pending consultation requests') : t('No requests yet. New bookings from clients appear here.')}
        </p>
      ) : (
        open.map((lead) => (
          <LeadCard
            key={lead.id}
            lead={lead}
            hi={locale === 'hi'}
            onChange={replace}
            onProblem={setProblem}
            focused={lead.id === focusedLeadId}
            waitForConfirmation={pendingOnly}
          />
        ))
      )}
    </>
  );
}

function LeadCard({
  lead, hi, onChange, onProblem, focused, waitForConfirmation,
}: { lead: Lead; hi: boolean; onChange: (l: Lead) => void; onProblem: (text: string | null) => void; focused: boolean; waitForConfirmation: boolean }) {
  const t = useT();
  const errorText = useErrorText();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!focused) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    ref.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  }, [focused]);
  const [busy, setBusy] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const latest = useRef(0);

  /**
   * Optimistic update: `optimistic` is shown at once, and replaced by the server's answer. If the server refuses,
   * the card goes back to how it was and the error appears above the list. In the pending queue the card
   * stays visible until the server confirms the decision.
   */
  const run = async (optimistic: Lead, fn: () => Promise<Lead>) => {
    const before = lead;
    const mine = ++latest.current;
    setBusy(true);
    onProblem(null);
    if (!waitForConfirmation) onChange(optimistic);
    setDeclining(false);
    try {
      const confirmed = await fn();
      if (mine === latest.current) onChange(confirmed);
    } catch (e) {
      if (!waitForConfirmation && mine === latest.current) onChange(before);
      onProblem(errorText(e, t('Something went wrong. Please try again.')));
    } finally {
      if (mine === latest.current) setBusy(false);
    }
  };

  // Ticking a document never waits for the server and never blocks the next tick.
  const toggle = (i: number) => {
    const next = lead.documentChecklist.map((c, j) => (j === i ? { ...c, done: !c.done } : c));
    return run({ ...lead, documentChecklist: next }, () => api.updateChecklist(lead.id, next));
  };

  const mode = lead.booking && CONSULTATION_MODES.find((m) => m.id === lead.booking!.mode);
  const accepted = lead.status === 'accepted';

  return (
    <article
      ref={ref}
      id={`lead-${lead.id}`}
      className={`rounded-panel border bg-paper p-4 ${focused ? 'border-bronze ring-2 ring-bronze/40' : 'border-line-soft'}`}
      aria-label={t('Consultation request')}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-body font-medium">
            {accepted && lead.citizenName ? lead.citizenName : t('A client')}
            {lead.category && <span className="font-normal text-muted"> · {t(practiceAreaLabel(lead.category))}</span>}
          </p>
          {lead.booking && (
            <p className="mt-1 text-small text-muted">
              {slotFormat(lead.booking.slotStart, hi)}
              {mode ? ` · ${t(mode.label)}` : ''}
            </p>
          )}
        </div>
        <span className="rounded-full border border-bronze/40 px-2.5 py-1 text-caption text-bronze-deep">
          {accepted ? t('Accepted') : t('New')}
        </span>
      </div>

      {lead.summaryShared && lead.summary && <p className="mt-3 text-small text-ink-soft">{lead.summary}</p>}
      {!lead.summaryShared && (
        <p className="mt-3 text-caption text-muted">{t('This client did not share a case summary.')}</p>
      )}

      {accepted && lead.citizenPhone && (
        <a href={`tel:${lead.citizenPhone}`} className="mt-3 inline-flex min-h-11 items-center gap-2 text-small text-bronze-deep">
          <Phone className="h-4 w-4" aria-hidden />
          {lead.citizenPhone}
        </a>
      )}

      {accepted && lead.documentChecklist.length > 0 && (
        <ul className="mt-3 space-y-1" aria-label={t('Documents to ask for')}>
          {lead.documentChecklist.map((c, i) => (
            <li key={`${c.label}-${i}`}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 text-small">
                <input type="checkbox" checked={c.done} onChange={() => toggle(i)} className="h-4 w-4 accent-[#8a5a1f]" />
                <span className={c.done ? 'text-muted line-through' : ''}>{c.label}</span>
              </label>
            </li>
          ))}
        </ul>
      )}

      {accepted && <SharedDocuments leadId={lead.id} />}

      {lead.status === 'new' && !declining && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="md" disabled={busy} onClick={() => run({ ...lead, status: 'accepted' }, () => api.acceptLead(lead.id))}>
            <Check className="h-4 w-4" aria-hidden />
            {t('Accept')}
          </Button>
          <Button size="md" variant="secondary" disabled={busy} onClick={() => setDeclining(true)}>{t('Decline')}</Button>
        </div>
      )}
      {lead.status === 'new' && declining && (
        <div className="mt-4 space-y-3">
          <label className="block text-small text-muted" htmlFor={`decline-${lead.id}`}>{t('Reason (optional, the client may see it)')}</label>
          <input id={`decline-${lead.id}`} className={fieldCls} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-2">
            <Button size="md" variant="danger" disabled={busy} onClick={() => run({ ...lead, status: 'declined' }, () => api.declineLead(lead.id, reason))}>{t('Decline request')}</Button>
            <Button size="md" variant="quiet" disabled={busy} onClick={() => setDeclining(false)}>{t('Cancel')}</Button>
          </div>
        </div>
      )}
    </article>
  );
}

/** Client files shared with an accepted lead. Read-only: view and download. */
function SharedDocuments({ leadId }: { leadId: string }) {
  const t = useT();
  const errorText = useErrorText();
  const { locale } = useLocale();
  const [docs, setDocs] = useState<VaultDocument[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => {
    api.listLeadDocuments(leadId).then(setDocs).catch(() => setDocs([]));
  }, [leadId]);

  const download = async (d: VaultDocument) => {
    setProblem(null);
    try {
      const blob = await api.getLeadDocumentFile(leadId, d.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = downloadName(d.name, d.mimeType);
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (e) {
      setProblem(errorText(e, t('The file could not be opened.')));
    }
  };

  if (!docs || docs.length === 0) return null;
  return (
    <div className="mt-3">
      <p className="text-caption text-muted">{t('Shared by the client')}</p>
      <ul className="mt-1">
        {docs.map((d) => (
          <li key={d.id}>
            <button type="button" onClick={() => download(d)} className="flex min-h-11 w-full items-center gap-2.5 text-left text-small text-bronze-deep hover:underline">
              <FileText className="h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0 truncate">{d.name}</span>
              <span className="shrink-0 text-caption text-muted">{formatBytes(d.size, locale)}</span>
            </button>
          </li>
        ))}
      </ul>
      {problem && <Notice tone="danger" className="mt-2">{problem}</Notice>}
    </div>
  );
}
