'use client';

import { useState } from 'react';

/** Initials in a thin bronze ring, or a local-demo cropped portrait when provided. */
export function initialsOf(name: string): string {
  const cleaned = name
    .replace(/^(adv\.?|advocate|dr\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '')
    .trim();
  if (!cleaned) return '??';
  return cleaned
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export function AdvocateMonogram({
  name,
  photoUrl,
  size = 'lg',
}: {
  name: string;
  photoUrl?: string;
  size?: 'md' | 'lg';
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const cls = size === 'lg' ? 'h-20 w-20 text-h2' : 'h-12 w-12 text-lead';

  if (photoUrl && !imgFailed) {
    return (
      <img
        src={photoUrl}
        alt={name || 'Advocate portrait'}
        onError={() => setImgFailed(true)}
        className={`shrink-0 rounded-full border border-bronze/40 bg-sunk object-cover object-top ${cls}`}
      />
    );
  }

  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full border border-bronze/40 bg-sunk font-display text-bronze-deep ${cls}`}>
      {initialsOf(name)}
    </span>
  );
}
