import type { AppRole, Role } from '@/lib/api/types';

/** Only allow same-origin, path-absolute redirects. */
export function safeNext(next: string | null | undefined, fallback: string): string {
  if (!next) return fallback;
  let value = next;
  try {
    value = decodeURIComponent(next);
  } catch {
    return fallback;
  }
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return fallback;
  if (/[\r\n\t]/.test(value) || value.includes('://')) return fallback;
  if (value.startsWith('/login') || value.startsWith('/signup')) return fallback;
  return value;
}

export function homeForRole(role: Role): string {
  return role === 'advocate' ? '/dashboard' : role === 'admin' ? '/admin' : '/account';
}

export function parseRole(v: string | null | undefined): AppRole {
  return v === 'advocate' ? 'advocate' : 'client';
}
