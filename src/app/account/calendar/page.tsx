import { Suspense } from 'react';
import { CalendarLoader } from '@/components/calendar/CalendarLoader';
import { DashboardFrame } from '@/components/dashboard/DashboardFrame';

export default function ClientCalendarPage() {
  return (
    <DashboardFrame role="client">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-raised" aria-busy="true" />}>
        <CalendarLoader role="client" />
      </Suspense>
    </DashboardFrame>
  );
}
