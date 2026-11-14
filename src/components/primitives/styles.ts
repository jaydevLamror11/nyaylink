/**
 * Shared class recipes for controls. One definition per control, used by every page and dialog.
 * Colours, radii, and motion come from the tokens in tailwind.config.ts.
 */

/** Single-line text fields, selects and textareas. The border is ink at 50% so it passes 3:1 against paper. */
export const fieldBase =
  'w-full rounded-control border bg-raised px-3.5 text-body text-ink placeholder:text-muted transition-colors duration-base ease-standard focus:border-forest [color-scheme:light]';
export const fieldHeight = 'h-12';
export const fieldBorder = (error?: string | boolean) => (error ? 'border-danger' : 'border-field');
/** Default field: base + height. Textareas use `fieldBase` with their own padding/height. */
export const fieldCls = `${fieldBase} ${fieldHeight} border-line-strong`;

export const buttonBase =
  'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium transition-colors duration-base ease-standard disabled:cursor-not-allowed disabled:opacity-50';

export const buttonVariants = {
  primary: 'bg-forest text-on-accent hover:bg-forest-deep disabled:hover:bg-forest shadow-sm',
  secondary: 'border border-line-strong bg-raised text-forest hover:bg-sunk hover:border-forest/40 disabled:hover:bg-raised disabled:hover:text-forest',
  quiet: 'text-muted hover:bg-sunk hover:text-ink',
  danger: 'bg-danger text-on-accent hover:bg-danger-deep disabled:hover:bg-danger',
} as const;

export const buttonSizes = {
  sm: 'h-10 px-3.5 text-caption',
  md: 'h-11 px-5 text-small',
  lg: 'h-12 px-6 text-body',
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
    on ? 'border-forest/20 bg-sage text-forest font-medium' : 'border-line bg-raised text-muted hover:border-forest/30 hover:text-ink'
  } ${className}`.trim();
}

/** Surface for a dashboard section: hairline border on the raised paper tone. */
export const panelCls = 'rounded-panel border border-line bg-raised shadow-paper';

/** Text link inside running copy. */
export const linkCls = 'rounded-sm text-forest font-medium underline-offset-4 hover:underline hover:text-forest-deep';
export const quietLinkCls = 'rounded-sm text-muted underline-offset-4 hover:text-ink hover:underline';
