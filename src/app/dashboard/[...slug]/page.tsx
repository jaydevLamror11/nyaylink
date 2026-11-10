import Link from 'next/link';
import { DashboardFrame } from '@/components/dashboard/DashboardFrame';

/** Unknown /dashboard/* paths: still behind the advocate guard (layout), then a calm not-found. */
export default function DashboardUnknown() {
  return (
    <DashboardFrame role="advocate">
      <div className="rounded-xl border border-[rgba(31,26,18,0.12)] bg-[#FFFFFF] p-8 sm:p-10">
        <p className="text-[12px] uppercase tracking-[0.2em] text-[#8F6A2A]">Not available yet</p>
        <h1 className="mt-3 font-playfair text-[28px] font-medium text-[#1F1A12]">This dashboard page does not exist.</h1>
        <p className="mt-2 max-w-md text-[15px] text-[#6A6154]">
          Try the overview or the calendar instead.
        </p>
        <Link href="/dashboard" className="mt-6 inline-block text-[14px] text-[#8F6A2A] underline-offset-4 hover:underline">
          Back to overview
        </Link>
      </div>
    </DashboardFrame>
  );
}
