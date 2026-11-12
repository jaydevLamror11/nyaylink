'use client';

import { useT } from '@/lib/i18n/locale';
import { N } from '@/lib/i18n/translate';

const LABELS: Record<string, { text: string; cls: string }> = {
  requested: { text: N('Requested'), cls: 'border-bronze text-bronze-deep' },
  confirmed: { text: N('Confirmed'), cls: 'border-bronze bg-bronze text-on-accent' },
  declined: { text: N('Declined'), cls: 'border-danger/50 text-danger-deep' },
  completed: { text: N('Completed'), cls: 'border-line-strong text-muted' },
  cancelled: { text: N('Cancelled'), cls: 'border-line-strong text-muted' },
};

export function BookingStatusBadge({ status }: { status: string }) {
  const t = useT();
  const l = LABELS[status] ?? { text: status, cls: 'border-line-strong text-muted' };
  return <span className={`inline-block rounded-full border px-2.5 py-0.5 text-caption ${l.cls}`}>{t(l.text)}</span>;
}
