import Link from 'next/link';
import { DashboardFrame } from '@/components/dashboard/DashboardFrame';

/** Unknown /dashboard/* paths: still behind the advocate guard (layout), then a calm not-found. */
export default function DashboardUnknown() {
  return (
    <DashboardFrame>
      <div className="rounded-xl border border-[rgba(243,237,226,0.12)] bg-[#111724] p-8 sm:p-10">
        <p className="text-[12px] uppercase tracking-[0.2em] text-[#C9A46A]">Not available yet</p>
        <h1 className="mt-3 font-playfair text-[28px] font-medium text-[#F3EDE2]">This dashboard page does not exist.</h1>
        <p className="mt-2 max-w-md text-[15px] text-[#A39B8C]">
          Only the overview is built so far. Case and calendar tools will come with the backend.
        </p>
        <Link href="/dashboard" className="mt-6 inline-block text-[14px] text-[#C9A46A] underline-offset-4 hover:underline">
          Back to overview
        </Link>
      </div>
    </DashboardFrame>
  );
}
