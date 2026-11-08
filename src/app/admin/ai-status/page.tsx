'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

interface ProviderStatus {
  service: string;
  name: string;
  isConfigured: boolean;
  model?: string;
  isCooling: boolean;
  coolingRemainingSeconds: number;
  coolingReason?: string;
  usage: {
    requests: number;
    characters: number;
    tokens: number;
  };
  quota: {
    dailyRequests?: number;
    monthlyCharacters?: number;
    thresholdPercent?: number;
  };
}

export default function AdminAiStatusPage() {
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/ai-status');
      if (!res.ok) {
        throw new Error(
          res.status === 403
            ? 'Access Forbidden. This page is only active in development mode.'
            : 'Failed to fetch status.'
        );
      }
      const data = await res.json();
      setProviders(data.providers || []);
    } catch (err: any) {
      setError(err.message || 'Error loading AI provider status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-[#0A0E16] text-[#F3EDE2] p-6 md:p-12 font-sans selection:bg-[#C9A46A]/30">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 mb-8 border-b border-[rgba(201,164,106,0.18)] gap-4">
          <div>
            <div className="flex items-center space-x-2 text-xs font-mono uppercase tracking-[0.25em] text-[#C9A46A] mb-1">
              <span>NyayLink Operations</span>
              <span>•</span>
              <span className="text-emerald-400">Dev Monitor</span>
            </div>
            <h1 className="font-serif text-3xl md:text-4xl font-medium text-[#F3EDE2]">
              AI Provider Health &amp; Quotas
            </h1>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={fetchStatus}
              disabled={loading}
              className="px-4 py-2 rounded text-xs font-semibold uppercase tracking-wider bg-[#070A10] border border-[rgba(201,164,106,0.3)] text-[#E9CFA0] hover:bg-[#C9A46A]/20 transition-all flex items-center space-x-2"
            >
              <svg
                className={`w-3.5 h-3.5 stroke-current fill-none ${loading ? 'animate-spin' : ''}`}
                viewBox="0 0 24 24"
                strokeWidth="2"
              >
                <path d="M1 4v6h6M23 20v-6h-6" />
                <path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 0 1 3.51 15" />
              </svg>
              <span>{loading ? 'Refreshing…' : 'Refresh'}</span>
            </button>
            <Link
              href="/ask"
              className="px-4 py-2 rounded text-xs font-semibold uppercase tracking-wider bg-[#C9A46A] text-[#0A0E16] hover:bg-[#D9B77E] transition-all"
            >
              Intake Desk →
            </Link>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded bg-rose-950/40 border border-rose-800/40 text-rose-300 text-sm">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="overflow-x-auto rounded-lg border border-[rgba(201,164,106,0.2)] bg-[#070A10]/80 shadow-2xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[rgba(201,164,106,0.15)] text-[11px] font-mono uppercase tracking-wider text-[#C9A46A] bg-[#0A0E16]">
                <th className="py-3.5 px-4">Service</th>
                <th className="py-3.5 px-4">Provider</th>
                <th className="py-3.5 px-4">Configured</th>
                <th className="py-3.5 px-4">Status / Cooldown</th>
                <th className="py-3.5 px-4">Today&apos;s Usage</th>
                <th className="py-3.5 px-4">Limit / Quota</th>
                <th className="py-3.5 px-4">Model ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(201,164,106,0.08)] text-sm">
              {providers.map((p) => {
                const dailyLimit = p.quota.dailyRequests;
                const monthlyLimit = p.quota.monthlyCharacters;
                let usagePercent = 0;
                let usageLabel = `${p.usage.requests} reqs`;

                if (dailyLimit) {
                  usagePercent = Math.min(100, Math.round((p.usage.requests / dailyLimit) * 100));
                  usageLabel = `${p.usage.requests} / ${dailyLimit.toLocaleString()} RPD`;
                } else if (monthlyLimit) {
                  usagePercent = Math.min(
                    100,
                    Math.round((p.usage.characters / monthlyLimit) * 100)
                  );
                  usageLabel = `${p.usage.characters.toLocaleString()} / ${monthlyLimit.toLocaleString()} chars`;
                }

                return (
                  <tr key={p.name} className="hover:bg-[#141A24]/40 transition-colors">
                    {/* Service */}
                    <td className="py-3.5 px-4 font-mono text-xs text-[#A39B8C]">
                      <span className="px-2 py-0.5 rounded bg-[#0A0E16] border border-[rgba(201,164,106,0.15)]">
                        {p.service}
                      </span>
                    </td>

                    {/* Name */}
                    <td className="py-3.5 px-4 font-medium text-[#F3EDE2]">
                      {p.name}
                    </td>

                    {/* Configured */}
                    <td className="py-3.5 px-4">
                      {p.isConfigured ? (
                        <span className="inline-flex items-center space-x-1.5 text-xs text-emerald-400 font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                          <span>Configured</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1.5 text-xs text-[#A39B8C]/60">
                          <span className="w-1.5 h-1.5 rounded-full bg-stone-500 inline-block" />
                          <span>Missing Key</span>
                        </span>
                      )}
                    </td>

                    {/* Status / Cooldown */}
                    <td className="py-3.5 px-4">
                      {p.isCooling ? (
                        <div className="flex flex-col">
                          <span className="inline-flex items-center space-x-1 text-xs text-amber-400 font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping inline-block" />
                            <span>Cooling ({p.coolingRemainingSeconds}s)</span>
                          </span>
                          {p.coolingReason && (
                            <span className="text-[10px] text-[#A39B8C] font-mono truncate max-w-[140px]">
                              {p.coolingReason}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center space-x-1.5 text-xs text-emerald-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                          <span>Active</span>
                        </span>
                      )}
                    </td>

                    {/* Usage */}
                    <td className="py-3.5 px-4 font-mono text-xs text-[#E9CFA0]">
                      <div>{usageLabel}</div>
                      {usagePercent > 0 && (
                        <div className="w-24 bg-[#0A0E16] h-1.5 rounded-full overflow-hidden mt-1 border border-[rgba(201,164,106,0.15)]">
                          <div
                            className={`h-full ${
                              usagePercent > 80 ? 'bg-rose-500' : 'bg-[#C9A46A]'
                            }`}
                            style={{ width: `${usagePercent}%` }}
                          />
                        </div>
                      )}
                    </td>

                    {/* Quota Limit */}
                    <td className="py-3.5 px-4 font-mono text-xs text-[#A39B8C]">
                      {dailyLimit ? `${dailyLimit.toLocaleString()} / day` : ''}
                      {monthlyLimit ? `${monthlyLimit.toLocaleString()} / mo` : ''}
                    </td>

                    {/* Model ID */}
                    <td className="py-3.5 px-4 font-mono text-xs text-[#A39B8C]/80 truncate max-w-[180px]">
                      {p.model || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer info */}
        <div className="mt-8 text-xs text-[#A39B8C] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <p>
            Failover order: Primary provider executes first. On 429/5xx/timeout, provider enters cooldown (60s doubling to 15m) and fails over immediately.
          </p>
          <span className="font-mono text-[11px] text-[#C9A46A]">
            Auto-refreshing every 15s
          </span>
        </div>
      </div>
    </div>
  );
}
