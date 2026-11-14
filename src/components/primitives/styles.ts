/**
 * Shared class recipes for controls. One definition per control, used by every page and dialog.
 * Colours, radii, and motion come from the tokens in tailwind.config.ts.
 */

/** Shared light-theme field recipe; interactive boundaries use the contrast-checked field token. */
export const fieldBase =
  'w-full rounded-control border bg-raised px-4 text-body text-ink placeholder:text-muted transition-colors duration-base ease-standard focus:border-forest [color-scheme:light]';
export const fieldHeight = 'h-12';
export const fieldBorder = (error?: string | boolean) => (error ? 'border-danger' : 'border-field');
/** Default field: base + height. Textareas use `fieldBase` with their own padding/height. */
export const fieldCls = `${fieldBase} ${fieldHeight} border-field`;

export const buttonBase =
  'inline-flex min-h-11 select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium transition-colors duration-base ease-standard disabled:cursor-not-allowed disabled:opacity-50';

export const buttonVariants = {
  primary: 'border border-forest bg-forest text-on-accent hover:border-forest-hover hover:bg-forest-hover disabled:hover:border-forest disabled:hover:bg-forest',
  secondary: 'border border-forest bg-transparent text-forest hover:bg-sage disabled:hover:bg-transparent',
  ghost: 'text-forest hover:bg-sage disabled:hover:bg-transparent',
  quiet: 'text-muted hover:bg-sage hover:text-ink disabled:hover:bg-transparent',
  link: 'text-bronze underline-offset-4 hover:text-bronze-deep hover:underline disabled:hover:no-underline',
  danger: 'bg-danger text-on-accent hover:bg-danger-deep disabled:hover:bg-danger',
} as const;

export const buttonSizes = {
  sm: 'h-11 px-3.5 text-caption',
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
  return `inline-flex min-h-11 items-center rounded-full border px-4 text-small transition-colors duration-base ease-standard ${
    on ? 'border-forest bg-sage text-forest' : 'border-field text-muted hover:border-forest hover:text-ink'
  } ${className}`.trim();
}

/** Surface for a dashboard section: hairline border on the raised paper tone. */
export const panelCls = 'rounded-panel border border-line bg-raised shadow-paper';

/** Text link inside running copy. */
export const linkCls = 'rounded-sm text-bronze underline-offset-4 hover:text-bronze-deep hover:underline';
export const quietLinkCls = 'rounded-sm text-muted underline-offset-4 hover:text-ink hover:underline';
