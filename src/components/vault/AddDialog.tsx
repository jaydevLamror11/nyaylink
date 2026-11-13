'use client';

import { Notice } from '@/components/primitives/Notice';

import { useId, useState } from 'react';
import { ChevronDown, FileText } from 'lucide-react';
import { ApiError, DOCUMENTS_REMOTE, type AppRole } from '@/lib/api';
import { useLocale, useT } from '@/lib/i18n/locale';
import { VAULT_CATEGORIES } from '@/lib/vault/categories';
import { formatBytes } from '@/lib/vault/files';
import { Modal } from '@/components/primitives/Modal';
import { buttonClass, fieldCls } from '@/components/primitives/styles';

interface AddDialogProps {
  role: AppRole;
  files: File[];
  defaultCategory: string;
  /** Saves one file. Rejects with ApiError. */
  onAdd: (file: File, category: string, note: string) => Promise<unknown>;
  onClose: (added: number) => void;
}

export function AddDialog({ role, files: initial, defaultCategory, onAdd, onClose }: AddDialogProps) {
  const t = useT();
  const { locale } = useLocale();
  const uid = useId();
  const [files, setFiles] = useState(initial);
  const [category, setCategory] = useState(defaultCategory);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    let queue = files;
    let count = added;
    try {
      while (queue.length) {
        await onAdd(queue[0], category, note);
        queue = queue.slice(1);
        count += 1;
        setFiles(queue);
        setAdded(count);
      }
      onClose(count);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : '';
      setError(
        code === 'vault_full'
          ? t('Your vault is full. Delete something to add more.')
          : t(DOCUMENTS_REMOTE ? 'This file could not be saved. Please try again.' : 'This file could not be saved in this browser. Please try again.'),
      );
      setBusy(false);
    }
  };

  return (
    <Modal title={files.length === 1 ? t('Add a document') : t('Add documents')} onClose={() => !busy && onClose(added)}>
      <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <ul className="space-y-2">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-control border border-line-soft bg-paper px-3 py-2.5">
                <FileText className="h-5 w-5 shrink-0 text-bronze-deep" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-small">{f.name}</span>
                <span className="shrink-0 text-caption text-muted">{formatBytes(f.size, locale)}</span>
              </li>
            ))}
          </ul>

          <div>
            <label htmlFor={`${uid}-cat`} className="mb-1.5 block text-caption text-muted">
              {t('Category')}
            </label>
            <div className="relative">
              <select id={`${uid}-cat`} data-autofocus value={category} onChange={(e) => setCategory(e.target.value)} className={`${fieldCls} appearance-none pr-8`}>
                {VAULT_CATEGORIES[role].map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(c.label)}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            </div>
            {files.length > 1 && <p className="mt-1.5 text-caption text-muted">{t('The same category and note are used for all of these files. You can change each one later.')}</p>}
          </div>

          <div>
            <label htmlFor={`${uid}-note`} className="mb-1.5 block text-caption text-muted">
              {role === 'advocate' ? t('Case or client (optional)') : t('Note (optional)')}
            </label>
            <textarea
              id={`${uid}-note`}
              value={note}
              maxLength={300}
              rows={2}
              onChange={(e) => setNote(e.target.value)}
              placeholder={role === 'advocate' ? t('e.g. Civil Suit 214/2026, Asha Verma') : t('e.g. Rent agreement for my flat')}
              className={`${fieldCls} h-auto resize-none py-2.5`}
            />
          </div>

          <p className="text-caption leading-relaxed text-muted">{DOCUMENTS_REMOTE ? t('Saved encrypted in your NyayLink vault. Only you can open it.') : t('Saved in this browser only. Nothing is uploaded to NyayLink.')}</p>
          {error && (
            <Notice tone="danger">{error}</Notice>
          )}
        </div>
        <div className="flex shrink-0 gap-3 border-t border-line-soft px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:justify-end sm:px-6">
          <button type="button" disabled={busy} onClick={() => onClose(added)} className={buttonClass({ variant: 'secondary', size: 'lg', className: 'flex-1 sm:flex-none' })}>
            {t('Cancel')}
          </button>
          <button type="submit" disabled={busy || files.length === 0} className={buttonClass({ size: 'lg', className: 'flex-1 sm:flex-none' })}>
            {busy ? t('Saving') : files.length === 1 ? t('Save document') : t('Save {n} documents', { n: files.length })}
          </button>
        </div>
      </form>
    </Modal>
  );
}
