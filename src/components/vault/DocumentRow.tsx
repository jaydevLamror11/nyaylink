'use client';

import { Download, Eye, File as FileIcon, FileText, Image as ImageIcon, Pencil } from 'lucide-react';
import type { Role, VaultDocument } from '@/lib/api';
import { useLocale, useT } from '@/lib/i18n/locale';
import { categoryLabel } from '@/lib/vault/categories';
import { formatBytes, formatDocDate, typeOf } from '@/lib/vault/files';

interface Props {
  role: Role;
  doc: VaultDocument;
  onPreview: (d: VaultDocument) => void;
  onDownload: (d: VaultDocument) => void;
  onEdit: (d: VaultDocument) => void;
}

const btn =
  'flex h-11 w-11 items-center justify-center rounded-lg text-[#6A6154] transition-colors hover:bg-[#F4EEE2] hover:text-[#1F1A12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8F6A2A]';

export function DocumentRow({ role, doc, onPreview, onDownload, onEdit }: Props) {
  const t = useT();
  const { locale } = useLocale();
  const kind = typeOf(doc.name)?.kind ?? 'doc';
  const Icon = kind === 'image' ? ImageIcon : kind === 'doc' ? FileIcon : FileText;
  const canPreview = kind !== 'doc';
  return (
    <li className="flex items-start gap-3 rounded-xl border border-[rgba(31,26,18,0.12)] bg-[#FFFFFF] p-4 sm:items-center sm:gap-4 sm:px-5">
      <span aria-hidden className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[rgba(143,106,42,0.1)] text-[#8F6A2A] sm:mt-0">
        <Icon className="h-5 w-5" strokeWidth={1.7} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-medium text-[#1F1A12]" title={doc.name}>
          {doc.name}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[#6A6154]">
          <span className="rounded-full border border-[rgba(143,106,42,0.35)] px-2 py-0.5 text-[11.5px] text-[#7A5820]">{t(categoryLabel(role, doc.category))}</span>
          <span>{formatBytes(doc.size, locale)}</span>
          <span aria-hidden>·</span>
          <span>{formatDocDate(doc.addedAt, locale)}</span>
        </p>
        {doc.note && <p className="mt-1.5 line-clamp-2 break-words text-[13.5px] text-[#3B3429]">{doc.note}</p>}
      </div>
      <div className="-mr-1 flex shrink-0 flex-col items-center sm:flex-row">
        {canPreview && (
          <button type="button" onClick={() => onPreview(doc)} className={btn} aria-label={t('Preview {name}', { name: doc.name })} title={t('Preview')}>
            <Eye className="h-[18px] w-[18px]" aria-hidden />
          </button>
        )}
        <button type="button" onClick={() => onDownload(doc)} className={btn} aria-label={t('Download {name}', { name: doc.name })} title={t('Download')}>
          <Download className="h-[18px] w-[18px]" aria-hidden />
        </button>
        <button type="button" onClick={() => onEdit(doc)} className={btn} aria-label={t('Edit {name}', { name: doc.name })} title={t('Edit')}>
          <Pencil className="h-[18px] w-[18px]" aria-hidden />
        </button>
      </div>
    </li>
  );
}
