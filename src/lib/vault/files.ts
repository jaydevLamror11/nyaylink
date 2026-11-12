import type { DateLocale } from '@/lib/calendar/dates';

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_TOTAL_BYTES = 200 * 1024 * 1024;
export const CLIENT_TOTAL_BYTES = 50 * 1024 * 1024;
/** Vault quota: advocates 200 MB, clients 50 MB (same as the backend). */
export const quotaFor = (role: 'client' | 'advocate') => (role === 'client' ? CLIENT_TOTAL_BYTES : MAX_TOTAL_BYTES);

export type FileKind = 'pdf' | 'image' | 'text' | 'doc';

const TYPES: Record<string, { mime: string; kind: FileKind }> = {
  pdf: { mime: 'application/pdf', kind: 'pdf' },
  jpg: { mime: 'image/jpeg', kind: 'image' },
  jpeg: { mime: 'image/jpeg', kind: 'image' },
  png: { mime: 'image/png', kind: 'image' },
  docx: { mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', kind: 'doc' },
};

/** For the file picker's `accept` attribute. */
export const ACCEPT = Object.keys(TYPES).map((e) => `.${e}`).join(',');

export const extension = (name: string) => {
  const i = name.lastIndexOf('.');
  return i > 0 ? name.slice(i + 1).toLowerCase() : '';
};

/** The type comes from the file extension, not from what the browser reports. */
export const typeOf = (name: string) => TYPES[extension(name)] ?? null;

export type FileProblem = 'type' | 'size' | 'empty';

export function checkFile(file: File): FileProblem | null {
  if (!typeOf(file.name)) return 'type';
  if (file.size === 0) return 'empty';
  if (file.size > MAX_FILE_BYTES) return 'size';
  return null;
}

export function formatBytes(bytes: number, locale: DateLocale = 'en'): string {
  const nf = new Intl.NumberFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { maximumFractionDigits: 1 });
  if (bytes < 1024) return `${nf.format(bytes)} B`;
  if (bytes < 1024 * 1024) return `${nf.format(bytes / 1024)} KB`;
  return `${nf.format(bytes / 1024 / 1024)} MB`;
}

const dateFmt = new Map<string, Intl.DateTimeFormat>();
export function formatDocDate(iso: string, locale: DateLocale = 'en'): string {
  let f = dateFmt.get(locale);
  if (!f) {
    f = new Intl.DateTimeFormat(locale === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    dateFmt.set(locale, f);
  }
  return f.format(new Date(iso));
}

/** File name to save under: keeps the user's rename but makes sure the extension still matches the content. */
export function downloadName(name: string, mimeType: string): string {
  const ext = Object.entries(TYPES).find(([, v]) => v.mime === mimeType)?.[0];
  const clean = name.replace(/[\\/:*?"<>|]+/g, '-').trim() || 'document';
  if (!ext) return clean;
  const have = extension(clean);
  const same = TYPES[have]?.mime === mimeType;
  return same ? clean : `${clean}.${ext}`;
}
