/** Monogram initials in a sage ring. Advocates cannot upload photos, so every profile is neutral and dignified. */
export function initialsOf(name: string): string {
  return name
    .replace(/^(adv\.?|advocate|dr\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export function AdvocateMonogram({ name, size = 'lg' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const cls =
    size === 'lg'
      ? 'h-20 w-20 text-h2'
      : size === 'md'
        ? 'h-12 w-12 text-lead'
        : 'h-9 w-9 text-caption';

  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full border border-forest/20 bg-sage font-display font-medium text-forest ${cls}`}
    >
      {initialsOf(name)}
    </span>
  );
}
