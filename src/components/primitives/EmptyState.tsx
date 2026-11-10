import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  children?: ReactNode;
  /** A button or link to move on (already translated by the caller). */
  action?: ReactNode;
  className?: string;
}

/** Nothing-here-yet panel: a thin bronze ring, a heading, one sentence and at most one action. */
export function EmptyState({ icon: Icon, title, children, action, className = '' }: EmptyStateProps) {
  return (
    <div className={`rounded-panel border border-line bg-raised/60 px-6 py-12 text-center ${className}`}>
      {Icon && (
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-bronze/40 text-bronze-deep">
          <Icon className="h-5 w-5" strokeWidth={1.6} aria-hidden />
        </div>
      )}
      <h2 className={`font-display text-h3 font-medium text-ink ${Icon ? 'mt-5' : ''}`}>{title}</h2>
      {children && <p className="mx-auto mt-2 max-w-md text-small text-muted">{children}</p>}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}
