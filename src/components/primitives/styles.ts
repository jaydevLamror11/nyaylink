/**
 * Shared class recipes for controls. One definition per control, used by every page and dialog.
 * Colours, radii, and motion come from the tokens in tailwind.config.ts.
 */

/** Single-line text fields, selects and textareas. The border is ink at 50% so it passes 3:1 against paper. */
export const fieldBase =
  'w-full rounded-control border bg-sunk px-3.5 text-body text-ink placeholder:text-muted transition-colors duration-base ease-standard focus:border-bronze-deep [color-scheme:light]';
export const fieldHeight = 'h-12';
export const fieldBorder = (error?: string | boolean) => (error ? 'border-danger' : 'border-field');
/** Default field: base + height. Textareas use `fieldBase` with their own padding/height. */
export const fieldCls = `${fieldBase} ${fieldHeight} border-field`;

export const buttonBase =
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium tracking-[0.01em] transition-[color,background-color,border-color,box-shadow,transform] duration-base ease-standard active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-y-0';

export const buttonVariants = {
  primary: 'bg-bronze text-on-accent shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_1px_2px_rgb(60_40_10/0.25)] hover:bg-bronze-deep hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_8px_20px_-6px_rgb(122_88_32/0.55)] disabled:hover:bg-bronze',
  secondary: 'border border-bronze text-bronze-deep hover:bg-bronze hover:text-on-accent disabled:hover:bg-transparent disabled:hover:text-bronze-deep',
  quiet: 'text-muted hover:bg-sunk-deep/60 hover:text-ink',
  danger: 'bg-danger text-on-accent hover:bg-danger-deep disabled:hover:bg-danger',
} as const;

export const buttonSizes = {
  sm: 'h-10 px-4 text-caption',
  md: 'h-11 px-6 text-small',
  lg: 'h-12 px-7 text-body',
} as const;

export type ButtonVariant = keyof typeof buttonVariants;
export type ButtonSize = keyof typeof buttonSizes;

export function buttonClass({
  variant = 'primary',
  size = 'lg',
  full = false,
  className = '',
}: { variant?: ButtonVariant; size?: ButtonSize; full?: boolean; className?: string } = {}) {
  return `${buttonBase} ${buttonVariants[variant]} ${buttonSizes[size]} ${full ? 'w-full' : ''} ${className}`.trim();
}

/** Toggle chip (filters, languages, practice areas). `on` is the pressed state. */
export function chipClass(on: boolean, className = '') {
  return `inline-flex h-10 items-center rounded-full border px-4 text-small transition-colors duration-base ease-standard ${
    on ? 'border-bronze bg-bronze/10 text-bronze-deep' : 'border-line-strong text-muted hover:border-bronze hover:text-ink'
  } ${className}`.trim();
}

/** Surface for a dashboard section: hairline border on the raised paper tone. */
export const panelCls = 'rounded-panel border border-line bg-raised shadow-paper';

/** Text link inside running copy. */
export const linkCls = 'rounded-sm text-bronze-deep underline-offset-4 hover:underline';
export const quietLinkCls = 'rounded-sm text-muted underline-offset-4 hover:text-ink hover:underline';
