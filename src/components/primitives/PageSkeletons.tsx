import { Skeleton } from './Skeleton';

/**
 * Route-level loading states (the `loading.tsx` files). Server components with no text, so they show the moment
 * a link is clicked, with the same outer sizes as the pages they stand in for, to keep the layout from jumping.
 */
const bar = 'h-5';

export function DirectorySkeleton() {
  return (
    <div className="min-h-[100dvh] bg-paper" role="status" aria-busy="true">
      <div className="h-16 border-b border-line" />
      <div className="mx-auto max-w-page px-5 py-10 sm:px-8 sm:py-14">
        <Skeleton className="h-10 w-72 max-w-full" />
        <Skeleton className={`${bar} mt-4 w-96 max-w-full`} />
        <Skeleton className="mt-8 h-14 w-full" />
        <div className="mt-8 space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 w-full rounded-panel" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="min-h-[100dvh] bg-paper" role="status" aria-busy="true">
      <div className="h-16 border-b border-line" />
      <div className="mx-auto w-full max-w-page px-5 py-10 sm:px-8 sm:py-14">
        <Skeleton className={`${bar} mb-6 w-32`} />
        <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="space-y-6">
            <div className="flex items-start gap-5">
              <Skeleton className="h-16 w-16 shrink-0 rounded-full" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-9 w-2/3" />
                <Skeleton className={`${bar} w-1/3`} />
              </div>
            </div>
            <Skeleton className="h-64 w-full rounded-panel" />
          </div>
          <Skeleton className="h-[34rem] w-full rounded-panel" />
        </div>
      </div>
    </div>
  );
}

/** Signed-in areas (dashboard, account, admin): a header bar and a few panels. */
export function DashboardSkeleton() {
  return (
    <div className="min-h-[100dvh] bg-paper" role="status" aria-busy="true">
      <div className="h-16 border-b border-line" />
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <Skeleton className="h-9 w-60 max-w-full" />
        <Skeleton className={`${bar} mt-3 w-40`} />
        <Skeleton className="mt-6 h-20 w-full rounded-panel" />
        <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-[1.35fr_1fr]">
          <Skeleton className="h-80 rounded-panel" />
          <Skeleton className="h-80 rounded-panel" />
        </div>
      </div>
    </div>
  );
}
