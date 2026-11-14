'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { aiApi, type AIStatus } from '@/lib/api/ai';
import { RoleGuard } from '@/components/dashboard/RoleGuard';
import { Notice } from '@/components/primitives/Notice';
import { buttonClass } from '@/components/primitives/styles';

function AIStatusView() {
  const [status, setStatus] = useState<AIStatus | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const refresh = useCallback(async () => {
    setLoading(true);
    try { setStatus(await aiApi.status()); setError(''); }
    catch { setError('Could not load AI status. Admin sign-in is required.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    void refresh();
    const timer = setInterval(() => void refresh(), 15000);
    return () => clearInterval(timer);
  }, [refresh]);
  const reset = async () => {
    setLoading(true);
    try { await aiApi.resetSarvam(); await refresh(); }
    catch { setError('Could not reset Sarvam cooldown. Please try again.'); setLoading(false); }
  };
  return (
    <main className="min-h-screen bg-paper px-4 py-12 text-ink md:px-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/admin" className="text-small text-bronze-deep">Back to admin</Link>
        <div className="my-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-h1">AI provider status</h1>
          <button type="button" onClick={() => void refresh()} disabled={loading} className={buttonClass({ variant: 'secondary' })}>Refresh</button>
        </div>
        {error && <Notice tone="warning" className="mb-6">{error}</Notice>}
        {status?.sarvamExhausted && (
          <Notice tone="warning" className="mb-6">
            <div className="flex flex-wrap items-center gap-4">
              <span>Sarvam credit exhausted. Automatic fallback is active for 24 hours.</span>
              <button type="button" onClick={() => void reset()} disabled={loading} className={buttonClass({ variant: 'secondary', size: 'sm' })}>Reset Sarvam cooldown</button>
            </div>
          </Notice>
        )}
        {status && !status.sarvamTrainingOptOutConfirmed && (
          <Notice tone="info" className="mb-6">Sarvam is paused until its workspace training opt-out is confirmed in backend configuration.</Notice>
        )}
        <div className="overflow-x-auto rounded-panel border border-line bg-raised">
          <table className="w-full text-left text-small">
            <caption className="sr-only">Provider availability, cooldowns and today&apos;s request counts</caption>
            <thead className="border-b border-line bg-sunk text-muted"><tr>
              {['Service', 'Provider', 'Model', 'Status', 'Requests today (IST)'].map((label) => <th key={label} scope="col" className="p-4">{label}</th>)}
            </tr></thead>
            <tbody className="divide-y divide-line-soft">
              {status?.providers.map((provider) => <tr key={`${provider.service}:${provider.provider}:${provider.model}`}>
                <td className="p-4 uppercase">{provider.service}</td><td className="p-4">{provider.provider}</td>
                <td className="p-4 font-mono text-caption">{provider.model}</td>
                <td className="p-4">{provider.sarvamExhausted ? 'Sarvam credit exhausted' : !provider.enabled ? 'Disabled / not configured' : provider.cooldownSeconds > 0 ? `Cooling (${provider.cooldownSeconds}s)` : 'Available'}</td>
                <td className="p-4">{provider.requestsToday}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <p className="mt-5 text-caption text-muted">Auto-refreshes every 15 seconds. Counts contain no conversation content. Cooldowns use Retry-After, otherwise 60 seconds doubling to 15 minutes.</p>
      </div>
    </main>
  );
}

export default function AdminAIStatusPage() {
  return <RoleGuard role="admin"><AIStatusView /></RoleGuard>;
}
