'use client';

import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Role, VaultDocument, VaultDocumentMeta } from '@/lib/api';
import { useT } from '@/lib/i18n/locale';
import { VAULT_CATEGORIES } from '@/lib/vault/categories';
import { fieldCls, Modal } from './Modal';

interface EditDialogProps {
  role: Role;
  doc: VaultDocument;
  onClose: () => void;
  onSave: (patch: VaultDocumentMeta) => Promise<void>;
  onDelete: () => Promise<void>;
}

export function EditDialog({ role, doc, onClose, onSave, onDelete }: EditDialogProps) {
  const t = useT();
  const uid = useId();
  const [name, setName] = useState(doc.name);
  const [category, setCategory] = useState(doc.category);
  const [note, setNote] = useState(doc.note ?? '');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState(false);
  const [nameError, setNameError] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(false);
    try {
      await fn();
    } catch {
      setError(true);
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setNameError(true);
    void run(() => onSave({ name, category, note }));
  };

  return (
    <Modal title={t('Edit document')} onClose={() => !busy && onClose()}>
      <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
          <div>
            <label htmlFor={`${uid}-name`} className="mb-1.5 block text-[13px] text-[#6A6154]">
              {t('Name')}
            </label>
            <input
              id={`${uid}-name`}
              data-autofocus
              value={name}
              maxLength={120}
              onChange={(e) => {
                setName(e.target.value);
                setNameError(false);
              }}
              aria-invalid={nameError}
              className={`${fieldCls} ${nameError ? '!border-[#B4452B]' : ''}`}
            />
            {nameError && (
              <p role="alert" className="mt-1.5 text-[12.5px] text-[#A33F27]">
                {t('Give this document a name.')}
              </p>
            )}
          </div>
          <div>
            <label htmlFor={`${uid}-cat`} className="mb-1.5 block text-[13px] text-[#6A6154]">
              {t('Category')}
            </label>
            <div className="relative">
              <select id={`${uid}-cat`} value={category} onChange={(e) => setCategory(e.target.value)} className={`${fieldCls} appearance-none pr-8`}>
                {VAULT_CATEGORIES[role].map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(c.label)}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A6154]" aria-hidden />
            </div>
          </div>
          <div>
            <label htmlFor={`${uid}-note`} className="mb-1.5 block text-[13px] text-[#6A6154]">
              {role === 'advocate' ? t('Case or client (optional)') : t('Note (optional)')}
            </label>
            <textarea id={`${uid}-note`} value={note} maxLength={300} rows={3} onChange={(e) => setNote(e.target.value)} className={`${fieldCls} h-auto resize-none py-2.5`} />
          </div>
          {error && (
            <p role="alert" className="rounded-lg border border-[rgba(180,69,43,0.35)] bg-[rgba(180,69,43,0.06)] px-3 py-2.5 text-[13.5px] text-[#A33F27]">
              {t('Something went wrong. Please try again.')}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-[rgba(31,26,18,0.1)] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <button type="button" disabled={busy} onClick={() => void run(onDelete)} className="h-11 rounded-lg bg-[#B4452B] px-4 text-[14px] font-medium text-[#FFFDF8] disabled:opacity-50">
                {t('Delete for good')}
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="h-11 px-3 text-[14px] text-[#6A6154] hover:text-[#1F1A12]">
                {t('Keep')}
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="h-11 px-1 text-left text-[14px] text-[#A33F27] hover:underline">
              {t('Delete document')}
            </button>
          )}
          <div className="flex gap-3">
            <button type="button" disabled={busy} onClick={onClose} className="h-12 flex-1 rounded-lg border border-[rgba(31,26,18,0.16)] px-5 text-[14.5px] hover:border-[#8F6A2A] sm:flex-none">
              {t('Cancel')}
            </button>
            <button type="submit" disabled={busy} className="h-12 flex-1 rounded-lg bg-[#8F6A2A] px-6 text-[14.5px] font-medium text-[#FFFDF8] transition-colors hover:bg-[#7A5A22] disabled:opacity-60 sm:flex-none">
              {busy ? t('Saving') : t('Save changes')}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
