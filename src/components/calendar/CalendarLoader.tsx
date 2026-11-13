'use client';

import dynamic from 'next/dynamic';
import type { Role } from '@/lib/api';

// The calendar is the largest screen in the app; it loads as its own chunk, behind a placeholder of the same height.
const CalendarWorkspace = dynamic(() => import('./CalendarWorkspace').then((m) => m.CalendarWorkspace), {
  ssr: false,
  loading: () => <div className="h-96 nl-skeleton rounded-xl bg-raised" aria-busy="true" />,
});

export function CalendarLoader({ role }: { role: Role }) {
  return <CalendarWorkspace role={role} />;
}
