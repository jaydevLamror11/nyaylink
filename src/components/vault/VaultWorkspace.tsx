'use client';

import { Notice } from '@/components/primitives/Notice';

import dynamic from 'next/dynamic';
import { useMemo, useRef, useState } from 'react';
import { ChevronDown, FolderLock, Plus, Search, Upload } from 'lucide-react';
import { DOCUMENTS_REMOTE, type AppRole, type VaultDocument } from '@/lib/api';
import { toast } from '@/components/auth/toast';
import { useLocale, useT } from '@/lib/i18n/locale';
import { categoryLabel, VAULT_CATEGORIES } from '@/lib/vault/categories';
import { ACCEPT, checkFile, formatBytes, MAX_FILE_BYTES, quotaFor } from '@/lib/vault/files';
import { useDocuments } from '@/lib/vault/use-documents';
import { AddDialog } from './AddDialog';
import { downloadDocument } from './download';
import { DocumentRow } from './DocumentRow';
import { EditDialog } from './EditDialog';
import { buttonClass, chipClass, fieldCls, panelCls } from '@/components/primitives/styles';
// The preview (PDF, image and text rendering) is only needed once someone opens a file.
const PreviewDialog = dynamic(() => import('./PreviewDialog').then((m) => m.PreviewDialog), { ssr: false });
import { Skeleton, SkeletonRows } from '@/components/primitives/Skeleton';

const NONE: VaultDocument[] = [];

type Sort = 'newest' | 'oldest' | 'name' | 'size';

export function VaultWorkspace({ role }: { role: AppRole }) {
  const t = useT();
  const { locale } = useLocale();
  const { docs, error, reload, add, update, remove } = useDocuments();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<Sort>('newest');
  const [pending, setPending] = useState<File[] | null>(null);
  const [editing, setEditing] = useState<VaultDocument | null>(null);
  const [previewing, setPreviewing] = useState<VaultDocument | null>(null);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const categories = VAULT_CATEGORIES[role];
  const all = docs ?? NONE;
  const used = all.reduce((sum, d) => sum + d.size, 0);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const d of all) m.set(d.category, (m.get(d.category) ?? 0) + 1);
    return m;
  }, [all]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = all.filter(
      (d) =>
        (category === 'all' || d.category === category) &&
        (!q || d.name.toLowerCase().includes(q) || (d.note ?? '').toLowerCase().includes(q)),
    );
    const by: Record<Sort, (a: VaultDocument, b: VaultDocument) => number> = {
      newest: (a, b) => b.addedAt.localeCompare(a.addedAt),
      oldest: (a, b) => a.addedAt.localeCompare(b.addedAt),
      name: (a, b) => a.name.localeCompare(b.name),
      size: (a, b) => b.size - a.size,
    };
    return list.sort(by[sort]);
  }, [all, query, category, sort]);

  const choose = (list: FileList | File[]) => {
    const files = Array.from(list);
    if (!files.length) return;
    const ok = files.filter((f) => checkFile(f) === null);
    const skipped = files.length - ok.length;
    if (skipped === 1) toast(t('One file was skipped. Use PDF, JPG, PNG or DOCX, up to {mb} MB.', { mb: MAX_FILE_BYTES / 1024 / 1024 }));
    else if (skipped > 1) toast(t('{n} files were skipped. Use PDF, JPG, PNG or DOCX, up to {mb} MB each.', { n: skipped, mb: MAX_FILE_BYTES / 1024 / 1024 }));
    if (ok.length) setPending(ok);
  };

  const download = (d: VaultDocument) => {
    downloadDocument(d).catch(() => toast(t('This document could not be opened.')));
  };

  const countLabel = (n: number) => (n === 1 ? t('1 document') : t('{n} documents', { n }));

  return (
    <div
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault();
          setDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        choose(e.dataTransfer.files);
      }}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-forest text-h1 font-medium">{t('Document vault')}</h1>
          <p className="mt-2 max-w-xl text-small text-muted">
            {role === 'advocate'
              ? t('Keep case papers, orders, drafts and client documents in one place.')
              : t('Keep your agreements, notices, receipts and ID proofs in one place.')}
          </p>
        </div>
        <button type="button" onClick={() => input.current?.click()} className={buttonClass({ size: 'md' })}>
          <Plus className="h-4 w-4" aria-hidden />
          {t('Add documents')}
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept={ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            choose(e.target.files ?? []);
            e.target.value = '';
          }}
        />
      </div>

      {DOCUMENTS_REMOTE ? (
        <Notice tone="info" title={t('Encrypted storage')} className="mt-6">
          {t('Files are encrypted before they are stored and can only be opened from your account.')}
        </Notice>
      ) : (
        <Notice tone="warning" title={t('Demo storage')} className="mt-6">
          {t('Demo mode: documents are saved only in this browser, on this device. They are not uploaded, encrypted or backed up, and clearing your browser data deletes them. Keep your originals safe elsewhere.')}
        </Notice>
      )}

      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t('Search documents')}
            placeholder={t('Search by name or note')}
            className={`${fieldCls} bg-raised pl-9`}
          />
        </div>
        <div className="relative sm:w-[190px]">
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={t('Sort by')} className={`${fieldCls} appearance-none bg-raised pr-8`}>
            <option value="newest">{t('Newest first')}</option>
            <option value="oldest">{t('Oldest first')}</option>
            <option value="name">{t('Name, A to Z')}</option>
            <option value="size">{t('Largest first')}</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
        </div>
      </div>

      <div className="-mx-4 mt-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="group" aria-label={t('Filter by category')}>
        <div className="flex gap-2 sm:flex-wrap">
          {[{ id: 'all', label: 'All' }, ...categories].map((c) => {
            const active = category === c.id;
            const n = c.id === 'all' ? all.length : (counts.get(c.id) ?? 0);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(c.id)}
                className={chipClass(active, 'shrink-0 gap-1.5')}
              >
                {t(c.label)}
                <span className="text-caption">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <section className="mt-5" aria-label={t('Your documents')}>
        {error ? (
          <Notice tone="danger">
            <p>{t('Your documents could not be loaded. This browser may be blocking storage, for example in private browsing.')}</p>
            <button type="button" onClick={reload} className={buttonClass({ variant: 'secondary', size: 'sm', className: 'mt-3' })}>
              {t('Try again')}
            </button>
          </Notice>
        ) : docs === null ? (
          <SkeletonRows rows={3} label={t('Loading')} />
        ) : all.length === 0 ? (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className={`flex w-full flex-col items-center rounded-panel border-2 border-dashed px-6 py-14 text-center transition-colors ${
              dragging ? 'border-bronze bg-bronze/10' : 'border-line-strong bg-raised hover:border-bronze'
            }`}
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-bronze/10 text-bronze-deep">
              <FolderLock className="h-6 w-6" strokeWidth={1.6} aria-hidden />
            </span>
            <span className="mt-4 font-display text-h3 text-ink">{t('Your vault is empty')}</span>
            <span className="mt-1.5 max-w-sm text-small text-muted">
              {t('Add a PDF, photo or Word file. You can also drag files onto this page.')}
            </span>
            <span className="mt-5 flex items-center gap-2 text-small font-medium text-bronze-deep">
              <Upload className="h-4 w-4" aria-hidden />
              {t('Choose files')}
            </span>
          </button>
        ) : shown.length === 0 ? (
          <div className={`${panelCls} p-6 text-center text-small text-muted`}>
            {t('No documents match. Try another word or category.')}
          </div>
        ) : (
          <ul className={`${panelCls} divide-y divide-line-soft`}>
            {shown.map((d) => (
              <DocumentRow key={d.id} role={role} doc={d} onPreview={setPreviewing} onDownload={download} onEdit={setEditing} />
            ))}
          </ul>
        )}
      </section>

      {docs && all.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between gap-3 text-caption text-muted">
            <span>{countLabel(all.length)}</span>
            <span>{t(DOCUMENTS_REMOTE ? '{used} of {total} used' : '{used} of {total} used in this browser', { used: formatBytes(used, locale), total: formatBytes(quotaFor(role), locale) })}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line-soft" role="presentation">
            <div className="h-full rounded-full bg-bronze" style={{ width: `${Math.min(100, Math.max(1, (used / quotaFor(role)) * 100))}%` }} />
          </div>
        </div>
      )}

      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-ink/40 p-6" aria-hidden>
          <div className="rounded-sheet border-2 border-dashed border-gold-soft bg-raised px-10 py-8 font-display text-h3 text-ink">{t('Drop files to add them')}</div>
        </div>
      )}

      {pending && (
        <AddDialog
          role={role}
          files={pending}
          defaultCategory={category !== 'all' ? category : 'other'}
          onAdd={(file, cat, note) => add(file, { category: cat, note })}
          onClose={(n) => {
            setPending(null);
            if (n > 0) toast(n === 1 ? t('Document added.') : t('{n} documents added.', { n }));
          }}
        />
      )}
      {editing && (
        <EditDialog
          role={role}
          doc={editing}
          onClose={() => setEditing(null)}
          onSave={async (patch) => {
            await update(editing.id, patch);
            setEditing(null);
            toast(t('Changes saved.'));
          }}
          onDelete={async () => {
            await remove(editing.id);
            setEditing(null);
            toast(t('Document deleted.'));
          }}
        />
      )}
      {previewing && <PreviewDialog doc={previewing} onClose={() => setPreviewing(null)} />}
    </div>
  );
}
