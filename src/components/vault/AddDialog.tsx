'use client';

import { useId, useState } from 'react';
import { ChevronDown, FileText } from 'lucide-react';
import { ApiError, type Role } from '@/lib/api';
import { useLocale, useT } from '@/lib/i18n/locale';
import { VAULT_CATEGORIES } from '@/lib/vault/categories';
import { formatBytes } from '@/lib/vault/files';
import { fieldCls, Modal } from './Modal';

interface AddDialogProps {
  role: Role;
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
          : t('This file could not be saved in this browser. Please try again.'),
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
              <li key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-lg border border-[rgba(31,26,18,0.1)] bg-[#FAF6EE] px-3 py-2.5">
                <FileText className="h-5 w-5 shrink-0 text-[#8F6A2A]" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-[14px]">{f.name}</span>
                <span className="shrink-0 text-[12.5px] text-[#6A6154]">{formatBytes(f.size, locale)}</span>
              </li>
            ))}
          </ul>

          <div>
            <label htmlFor={`${uid}-cat`} className="mb-1.5 block text-[13px] text-[#6A6154]">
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
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A6154]" aria-hidden />
            </div>
            {files.length > 1 && <p className="mt-1.5 text-[12.5px] text-[#6A6154]">{t('The same category and note are used for all of these files. You can change each one later.')}</p>}
          </div>

          <div>
            <label htmlFor={`${uid}-note`} className="mb-1.5 block text-[13px] text-[#6A6154]">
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

          <p className="text-[12.5px] leading-relaxed text-[#6A6154]">{t('Saved in this browser only. Nothing is uploaded to NyayLink.')}</p>
          {error && (
            <p role="alert" className="rounded-lg border border-[rgba(180,69,43,0.35)] bg-[rgba(180,69,43,0.06)] px-3 py-2.5 text-[13.5px] text-[#A33F27]">
              {error}
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-3 border-t border-[rgba(31,26,18,0.1)] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:justify-end sm:px-6">
          <button type="button" disabled={busy} onClick={() => onClose(added)} className="h-12 flex-1 rounded-lg border border-[rgba(31,26,18,0.16)] px-5 text-[14.5px] hover:border-[#8F6A2A] disabled:opacity-50 sm:flex-none">
            {t('Cancel')}
          </button>
          <button type="submit" disabled={busy || files.length === 0} className="h-12 flex-1 rounded-lg bg-[#8F6A2A] px-6 text-[14.5px] font-medium text-[#FFFDF8] transition-colors hover:bg-[#7A5A22] disabled:opacity-60 sm:flex-none">
            {busy ? t('Saving') : files.length === 1 ? t('Save document') : t('Save {n} documents', { n: files.length })}
          </button>
        </div>
      </form>
    </Modal>
  );
}
