'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ZodTypeAny } from 'zod';

type Errors<T> = Partial<Record<keyof T, string>>;

function collect<T>(schema: ZodTypeAny, values: T): Errors<T> {
  const r = schema.safeParse(values);
  if (r.success) return {};
  const out: Errors<T> = {};
  for (const issue of r.error.issues) {
    const k = issue.path[0] as keyof T;
    if (k !== undefined && !out[k]) out[k] = issue.message;
  }
  return out;
}

/** Small zod-backed form state: validates on blur and on submit, never clears input. */
export function useAuthForm<T extends Record<string, unknown>>(schema: ZodTypeAny, initial: T) {
  const [values, setValues] = useState<T>(initial);
  const [errors, setErrors] = useState<Errors<T>>({});
  const touched = useRef<Set<keyof T>>(new Set());
  const valuesRef = useRef(values);
  valuesRef.current = values;

  // When the schema changes (the visitor switched language), re-word errors that are already showing.
  useEffect(() => {
    setErrors((prev) => {
      const fresh = collect(schema, valuesRef.current);
      const next: Errors<T> = {};
      for (const k of Object.keys(prev) as (keyof T)[]) if (prev[k]) next[k] = fresh[k];
      return next;
    });
  }, [schema]);

  const revalidate = useCallback(
    (field: keyof T, next: T) => {
      const errs = collect(schema, next);
      setErrors((prev) => ({ ...prev, [field]: errs[field] }));
    },
    [schema],
  );

  const set = useCallback(
    <K extends keyof T>(field: K, value: T[K]) => {
      const next = { ...valuesRef.current, [field]: value };
      valuesRef.current = next;
      setValues(next);
      if (touched.current.has(field)) revalidate(field, next);
    },
    [revalidate],
  );

  const blur = useCallback(
    (field: keyof T) => {
      touched.current.add(field);
      revalidate(field, valuesRef.current);
    },
    [revalidate],
  );

  /** Validates every field; returns true when valid and focuses the first error otherwise. */
  const validateAll = useCallback(
    (idPrefix: string) => {
      const errs = collect(schema, valuesRef.current);
      Object.keys(valuesRef.current).forEach((k) => touched.current.add(k as keyof T));
      setErrors(errs);
      const first = Object.keys(valuesRef.current).find((k) => errs[k as keyof T]);
      if (first) {
        requestAnimationFrame(() => {
          const el =
            document.getElementById(`${idPrefix}-${first}`) ??
            document.querySelector<HTMLElement>(`[data-field="${idPrefix}-${first}"] button`);
          el?.focus();
        });
        return false;
      }
      return true;
    },
    [schema],
  );

  return { values, errors, set, blur, validateAll, setErrors };
}
