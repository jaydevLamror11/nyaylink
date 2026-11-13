'use client';

import { useCallback } from 'react';
import { errorMessage } from './errors';
import { useLocale } from './locale';

/** `errorText(err, fallback)`: the visitor-language message for an API error (see errors.ts). */
export function useErrorText() {
  const { locale } = useLocale();
  return useCallback((err: unknown, fallback: string) => errorMessage(locale, err, fallback), [locale]);
}
