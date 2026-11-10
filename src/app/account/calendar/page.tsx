import { Suspense } from 'react';
import { CalendarWorkspace } from '@/components/calendar/CalendarWorkspace';
import { DashboardFrame } from '@/components/dashboard/DashboardFrame';

export default function ClientCalendarPage() {
  return (
    <DashboardFrame role="client">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-[#FFFFFF]" aria-busy="true" />}>
        <CalendarWorkspace role="client" />
      </Suspense>
    </DashboardFrame>
  );
}
