'use client';

import type { ButtonHTMLAttributes } from 'react';
import { ArrowRight } from 'lucide-react';
import { buttonClass, type ButtonSize, type ButtonVariant } from './styles';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  full?: boolean;
  /** Shows a spinner, disables the button and (with `loadingText`) swaps the label. */
  loading?: boolean;
  loadingText?: string;
}

/** For links that should look like buttons, put `buttonClass({ variant, size })` on the <Link>. */
export function Button({ variant, size, full, className, type = 'button', loading, loadingText, disabled, children, ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size, full, className })}
      {...rest}
    >
      {loading && <span aria-hidden className="nl-spin inline-block h-4 w-4 shrink-0 rounded-full border-2 border-current border-t-transparent" />}
      {loading && loadingText ? loadingText : children}
      {variant === 'link' && !loading && <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />}
    </button>
  );
}
