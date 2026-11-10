/** Loading placeholder. Size and shape come from `className` (for example `h-4 w-1/2`). Motion stops under reduced-motion. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`nl-skeleton rounded-control ${className}`} />;
}

/** A list of row placeholders, announced to assistive tech once as "Loading". */
export function SkeletonRows({ rows = 3, label, className = '' }: { rows?: number; label: string; className?: string }) {
  return (
    <div role="status" aria-label={label} className={`space-y-3 ${className}`}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-panel" />
      ))}
    </div>
  );
}
