'use client';

import { Notice } from '@/components/primitives/Notice';

import { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { AppRole, VaultDocument, VaultDocumentMeta } from '@/lib/api';
import { useT } from '@/lib/i18n/locale';
import { VAULT_CATEGORIES } from '@/lib/vault/categories';
import { Modal } from '@/components/primitives/Modal';
import { buttonClass, fieldCls } from '@/components/primitives/styles';

interface EditDialogProps {
  role: AppRole;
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
            <label htmlFor={`${uid}-name`} className="mb-1.5 block text-caption text-muted">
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
              className={`${fieldCls} ${nameError ? '!border-danger' : ''}`}
            />
            {nameError && (
              <p role="alert" className="mt-1.5 text-caption text-danger-deep">
                {t('Give this document a name.')}
              </p>
            )}
          </div>
          <div>
            <label htmlFor={`${uid}-cat`} className="mb-1.5 block text-caption text-muted">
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
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
            </div>
          </div>
          <div>
            <label htmlFor={`${uid}-note`} className="mb-1.5 block text-caption text-muted">
              {role === 'advocate' ? t('Case or client (optional)') : t('Note (optional)')}
            </label>
            <textarea id={`${uid}-note`} value={note} maxLength={300} rows={3} onChange={(e) => setNote(e.target.value)} className={`${fieldCls} h-auto resize-none py-2.5`} />
          </div>
          {error && (
            <Notice tone="danger">{t('Something went wrong. Please try again.')}</Notice>
          )}
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-3 border-t border-line-soft px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          {confirmDelete ? (
            <div className="flex items-center gap-2">
              <button type="button" disabled={busy} onClick={() => void run(onDelete)} className={buttonClass({ variant: 'danger', size: 'md' })}>
                {t('Delete for good')}
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className={buttonClass({ variant: 'quiet', size: 'md' })}>
                {t('Keep')}
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmDelete(true)} className="min-h-11 rounded-control px-1 text-left text-small text-danger-deep hover:underline">
              {t('Delete document')}
            </button>
          )}
          <div className="flex gap-3">
            <button type="button" disabled={busy} onClick={onClose} className={buttonClass({ variant: 'secondary', size: 'lg', className: 'flex-1 sm:flex-none' })}>
              {t('Cancel')}
            </button>
            <button type="submit" disabled={busy} className={buttonClass({ size: 'lg', className: 'flex-1 sm:flex-none' })}>
              {busy ? t('Saving') : t('Save changes')}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
