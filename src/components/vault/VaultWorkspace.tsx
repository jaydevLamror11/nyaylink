'use client';

import { useMemo, useRef, useState } from 'react';
import { ChevronDown, FolderLock, Plus, Search, Upload } from 'lucide-react';
import type { Role, VaultDocument } from '@/lib/api';
import { toast } from '@/components/auth/toast';
import { useLocale, useT } from '@/lib/i18n/locale';
import { categoryLabel, VAULT_CATEGORIES } from '@/lib/vault/categories';
import { ACCEPT, checkFile, formatBytes, MAX_FILE_BYTES, MAX_TOTAL_BYTES } from '@/lib/vault/files';
import { useDocuments } from '@/lib/vault/use-documents';
import { AddDialog } from './AddDialog';
import { downloadDocument } from './download';
import { DocumentRow } from './DocumentRow';
import { EditDialog } from './EditDialog';
import { fieldCls } from './Modal';
import { PreviewDialog } from './PreviewDialog';

const NONE: VaultDocument[] = [];

type Sort = 'newest' | 'oldest' | 'name' | 'size';

export function VaultWorkspace({ role }: { role: Role }) {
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
    if (skipped === 1) toast(t('One file was skipped. Use PDF, JPG, PNG, WebP, DOC, DOCX or TXT, up to {mb} MB.', { mb: MAX_FILE_BYTES / 1024 / 1024 }));
    else if (skipped > 1) toast(t('{n} files were skipped. Use PDF, JPG, PNG, WebP, DOC, DOCX or TXT, up to {mb} MB each.', { n: skipped, mb: MAX_FILE_BYTES / 1024 / 1024 }));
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
          <p className="text-[12px] uppercase tracking-[0.2em] text-[#8F6A2A]">{t('Documents')}</p>
          <h1 className="mt-2 font-playfair text-[30px] font-medium leading-tight sm:text-[38px]">{t('Document vault')}</h1>
          <p className="mt-2 max-w-xl text-[15px] text-[#6A6154]">
            {role === 'advocate'
              ? t('Keep case papers, orders, drafts and client documents in one place.')
              : t('Keep your agreements, notices, receipts and ID proofs in one place.')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex h-12 items-center gap-2 rounded-lg bg-[#8F6A2A] px-5 text-[14.5px] font-medium text-[#FFFDF8] transition-colors hover:bg-[#7A5A22]"
        >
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

      <p className="mt-6 rounded-xl border border-[rgba(143,106,42,0.3)] bg-[rgba(143,106,42,0.06)] px-4 py-3 text-[13px] leading-relaxed text-[#6A5420]">
        {t('Demo mode: documents are saved only in this browser, on this device. They are not uploaded, encrypted or backed up, and clearing your browser data deletes them. Keep your originals safe elsewhere.')}
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A6154]" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={t('Search documents')}
            placeholder={t('Search by name or note')}
            className={`${fieldCls} bg-[#FFFFFF] pl-9`}
          />
        </div>
        <div className="relative sm:w-[190px]">
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label={t('Sort by')} className={`${fieldCls} appearance-none bg-[#FFFFFF] pr-8`}>
            <option value="newest">{t('Newest first')}</option>
            <option value="oldest">{t('Oldest first')}</option>
            <option value="name">{t('Name, A to Z')}</option>
            <option value="size">{t('Largest first')}</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6A6154]" aria-hidden />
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
                className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[13.5px] transition-colors ${
                  active
                    ? 'border-[#8F6A2A] bg-[rgba(143,106,42,0.1)] text-[#7A5820]'
                    : 'border-[rgba(31,26,18,0.14)] bg-[#FFFFFF] text-[#6A6154] hover:text-[#1F1A12]'
                }`}
              >
                {t(c.label)}
                <span className="text-[12px] opacity-70">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <section className="mt-5" aria-label={t('Your documents')}>
        {error ? (
          <div className="rounded-xl border border-[rgba(31,26,18,0.12)] bg-[#FFFFFF] p-6">
            <p className="text-[14.5px] text-[#6A6154]">{t('Your documents could not be loaded. This browser may be blocking storage, for example in private browsing.')}</p>
            <button type="button" onClick={reload} className="mt-3 text-[14px] text-[#8F6A2A] underline-offset-4 hover:underline">
              {t('Try again')}
            </button>
          </div>
        ) : docs === null ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[88px] animate-pulse rounded-xl bg-[#FFFFFF]" />
            ))}
          </div>
        ) : all.length === 0 ? (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className={`flex w-full flex-col items-center rounded-xl border-2 border-dashed px-6 py-14 text-center transition-colors ${
              dragging ? 'border-[#8F6A2A] bg-[rgba(143,106,42,0.08)]' : 'border-[rgba(31,26,18,0.18)] bg-[#FFFFFF] hover:border-[#8F6A2A]'
            }`}
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[rgba(143,106,42,0.1)] text-[#8F6A2A]">
              <FolderLock className="h-6 w-6" strokeWidth={1.6} aria-hidden />
            </span>
            <span className="mt-4 font-playfair text-[22px] text-[#1F1A12]">{t('Your vault is empty')}</span>
            <span className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-[#6A6154]">
              {t('Add a PDF, photo or Word file. You can also drag files onto this page.')}
            </span>
            <span className="mt-5 flex items-center gap-2 text-[14px] font-medium text-[#8F6A2A]">
              <Upload className="h-4 w-4" aria-hidden />
              {t('Choose files')}
            </span>
          </button>
        ) : shown.length === 0 ? (
          <div className="rounded-xl border border-[rgba(31,26,18,0.12)] bg-[#FFFFFF] p-6 text-[14.5px] text-[#6A6154]">
            {t('No documents match. Try another word or category.')}
          </div>
        ) : (
          <ul className="space-y-3">
            {shown.map((d) => (
              <DocumentRow key={d.id} role={role} doc={d} onPreview={setPreviewing} onDownload={download} onEdit={setEditing} />
            ))}
          </ul>
        )}
      </section>

      {docs && all.length > 0 && (
        <div className="mt-6">
          <div className="flex items-center justify-between gap-3 text-[12.5px] text-[#6A6154]">
            <span>{countLabel(all.length)}</span>
            <span>{t('{used} of {total} used in this browser', { used: formatBytes(used, locale), total: formatBytes(MAX_TOTAL_BYTES, locale) })}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[rgba(31,26,18,0.1)]" role="presentation">
            <div className="h-full rounded-full bg-[#8F6A2A]" style={{ width: `${Math.min(100, Math.max(1, (used / MAX_TOTAL_BYTES) * 100))}%` }} />
          </div>
        </div>
      )}

      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-[#1F1A12]/40 p-6" aria-hidden>
          <div className="rounded-2xl border-2 border-dashed border-[#E9CFA0] bg-[#FFFDF8] px-10 py-8 font-playfair text-[22px] text-[#1F1A12]">{t('Drop files to add them')}</div>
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
