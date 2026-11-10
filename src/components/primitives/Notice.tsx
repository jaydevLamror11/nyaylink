import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, Siren, XCircle, type LucideIcon } from 'lucide-react';

const TONES = {
  info: { box: 'border-bronze/30 bg-bronze/[0.07] text-ink-soft', icon: 'text-bronze-deep', Icon: Info, role: 'status' },
  success: { box: 'border-success/35 bg-success/[0.07] text-ink-soft', icon: 'text-success', Icon: CheckCircle2, role: 'status' },
  warning: { box: 'border-warning/40 bg-warning/[0.08] text-ink-soft', icon: 'text-warning', Icon: AlertTriangle, role: 'status' },
  danger: { box: 'border-danger/40 bg-danger/[0.07] text-danger-deep', icon: 'text-danger-deep', Icon: XCircle, role: 'alert' },
  /** Safety notices (for example "call 112"). Stronger fill so it is never mistaken for an ordinary message. */
  emergency: { box: 'border-danger/50 bg-danger/[0.12] font-medium text-danger-deep', icon: 'text-danger-deep', Icon: Siren, role: 'alert' },
} as const satisfies Record<string, { box: string; icon: string; Icon: LucideIcon; role: string }>;

export type NoticeTone = keyof typeof TONES;

interface NoticeProps {
  tone?: NoticeTone;
  title?: ReactNode;
  children?: ReactNode;
  /** Full-width strip (border top/bottom only) instead of a bordered panel. */
  bar?: boolean;
  /** Overrides the default role (alert for danger/emergency, status otherwise). */
  role?: 'alert' | 'status' | 'note';
  className?: string;
}

/** Inline message block for information, success, warnings, errors and safety notices. */
export function Notice({ tone = 'info', title, children, bar = false, role, className = '' }: NoticeProps) {
  const c = TONES[tone];
  return (
    <div
      role={role ?? c.role}
      className={`flex items-start gap-3 text-small ${c.box} ${
        bar ? 'border-y px-gutter py-3' : 'rounded-panel border px-4 py-3'
      } ${className}`}
    >
      <c.Icon className={`mt-0.5 h-[18px] w-[18px] shrink-0 ${c.icon}`} strokeWidth={1.8} aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-medium text-ink">{title}</p>}
        {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
      </div>
    </div>
  );
}
