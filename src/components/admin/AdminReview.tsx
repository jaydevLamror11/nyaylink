'use client';

import { useCallback, useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import Link from 'next/link';
import { api, ApiError, type AdminAdvocate } from '@/lib/api';
import { barCouncilName } from '@/lib/constants/bar-councils';
import { practiceAreaLabel } from '@/lib/constants/practice-areas';
import { languageLabel } from '@/lib/language-options';
import { Button } from '@/components/primitives/Button';
import { EmptyState } from '@/components/primitives/EmptyState';
import { Notice } from '@/components/primitives/Notice';
import { SkeletonRows } from '@/components/primitives/Skeleton';
import { fieldBase, panelCls } from '@/components/primitives/styles';

/** Admin-only: advocates waiting for an enrollment check. Verify, or reject with a reason. */
export function AdminReview() {
  const [list, setList] = useState<AdminAdvocate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const load = useCallback(() => {
    setError(null);
    api.listAdvocatesForReview('pending').then(setList).catch((e) => setError(e instanceof ApiError ? e.message : 'The list could not be loaded.'));
  }, []);
  useEffect(load, [load]);

  const done = (id: string) => setList((prev) => (prev ?? []).filter((a) => a.id !== id));

  const signOut = async () => {
    setSigningOut(true);
    await api.signOut();
    window.location.assign('/');
  };

  return (
    <main className="min-h-[100dvh] bg-paper">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4">
          <span className="font-display text-forest text-h3 font-medium">NyayLink · Admin</span>
          <Link href="/admin/ai-status" className="text-small text-forest underline underline-offset-4">AI provider status</Link>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="flex h-11 items-center gap-1.5 rounded-control border border-line-strong px-3 text-caption text-ink hover:border-forest disabled:opacity-50"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden />
            {signingOut ? 'Signing out' : 'Sign out'}
          </button>
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-5 py-8">
        <h1 className="font-display text-forest text-h1 font-medium">Advocates awaiting review</h1>
        <p className="mt-2 text-small text-muted">Check the enrollment details against the Bar Council record, then verify or reject.</p>
        <div className="mt-6 space-y-4">
          {error ? (
            <Notice tone="danger">{error}</Notice>
          ) : list === null ? (
            <SkeletonRows rows={3} label="Loading" />
          ) : list.length === 0 ? (
            <EmptyState title="Nothing to review">No advocates are waiting for verification.</EmptyState>
          ) : (
            list.map((a) => <Card key={a.id} advocate={a} onDone={() => done(a.id)} />)
          )}
        </div>
      </div>
    </main>
  );
}

function Card({ advocate: a, onDone }: { advocate: AdminAdvocate; onDone: () => void }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setProblem(null);
    try {
      await fn();
      onDone();
    } catch (e) {
      setProblem(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  };

  const reasonOk = reason.trim().length >= 3;
  return (
    <article className={`${panelCls} p-5`} aria-label={a.name}>
      <h2 className="font-display text-h3 font-medium">{a.name}</h2>
      <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 text-small sm:grid-cols-2">
        <Row k="Bar Council" v={barCouncilName(a.barCouncil)} />
        <Row k="Enrollment no." v={a.enrollmentNumber} mono />
        <Row k="Enrolled in" v={String(a.enrollmentYear)} />
        <Row k="City" v={a.city} />
        <Row k="Email" v={a.email ?? '–'} />
        <Row k="Phone" v={a.phone ?? '–'} />
        <Row k="Practice areas" v={a.practiceAreas.map(practiceAreaLabel).join(', ')} />
        <Row k="Languages" v={a.languages.map(languageLabel).join(', ')} />
        <Row k="Signed up" v={new Date(a.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} />
      </dl>
      {problem && <Notice tone="danger" className="mt-4">{problem}</Notice>}
      {!rejecting ? (
        <div className="mt-5 flex flex-wrap gap-2">
          <Button size="md" disabled={busy} onClick={() => run(() => api.verifyAdvocate(a.id))}>Verify</Button>
          <Button size="md" variant="secondary" disabled={busy} onClick={() => setRejecting(true)}>Reject</Button>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          <label htmlFor={`reason-${a.id}`} className="block text-small text-muted">Reason (required, the advocate will see it)</label>
          <textarea
            id={`reason-${a.id}`}
            className={`${fieldBase} min-h-24 border-field py-3`}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex gap-2">
            <Button size="md" variant="danger" disabled={busy || !reasonOk} onClick={() => run(() => api.rejectAdvocate(a.id, reason.trim()))}>Reject advocate</Button>
            <Button size="md" variant="quiet" disabled={busy} onClick={() => setRejecting(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </article>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4 sm:block">
      <dt className="text-caption text-muted">{k}</dt>
      <dd className={`text-ink ${mono ? 'font-mono text-caption' : ''}`}>{v}</dd>
    </div>
  );
}
