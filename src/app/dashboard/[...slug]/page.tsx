import Link from 'next/link';
import { DashboardFrame } from '@/components/dashboard/DashboardFrame';

/** Unknown /dashboard/* paths: still behind the advocate guard (layout), then a calm not-found. */
export default function DashboardUnknown() {
  return (
    <DashboardFrame role="advocate">
      <div className="rounded-xl border border-line bg-raised p-8 sm:p-10">
        <p className="text-[12px] uppercase tracking-[0.2em] text-bronze-deep">Not available yet</p>
        <h1 className="mt-3 font-display text-[28px] font-medium text-ink">This dashboard page does not exist.</h1>
        <p className="mt-2 max-w-md text-[15px] text-muted">
          Try the overview or the calendar instead.
        </p>
        <Link href="/dashboard" className="mt-6 inline-block text-[14px] text-bronze-deep underline-offset-4 hover:underline">
          Back to overview
        </Link>
      </div>
    </DashboardFrame>
  );
}
