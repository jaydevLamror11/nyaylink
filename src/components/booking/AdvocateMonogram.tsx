/** Initials in a thin bronze ring. Advocates cannot upload photos, so every profile looks the same. */
export function initialsOf(name: string): string {
  return name
    .replace(/^(adv\.?|advocate|dr\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export function AdvocateMonogram({ name, size = 'lg' }: { name: string; size?: 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'h-20 w-20 text-h2' : 'h-12 w-12 text-lead';
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full border border-bronze/40 bg-sunk font-display text-bronze-deep ${cls}`}>
      {initialsOf(name)}
    </span>
  );
}
