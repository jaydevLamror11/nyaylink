'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api, type VaultDocument } from '@/lib/api';
import { useT } from '@/lib/i18n/locale';
import { typeOf } from '@/lib/vault/files';
import { downloadDocument } from './download';
import { Modal } from './Modal';

type Loaded = { url: string; text?: string } | 'error';

export function PreviewDialog({ doc, onClose }: { doc: VaultDocument; onClose: () => void }) {
  const t = useT();
  const kind = typeOf(doc.name)?.kind ?? (doc.mimeType === 'application/pdf' ? 'pdf' : doc.mimeType.startsWith('image/') ? 'image' : 'doc');
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let alive = true;
    let url: string | null = null;
    api
      .getDocumentFile(doc.id)
      .then(async (blob) => {
        url = URL.createObjectURL(blob);
        const text = kind === 'text' ? (await blob.slice(0, 200_000).text()) : undefined;
        if (alive) setLoaded({ url, text });
      })
      .catch(() => alive && setLoaded('error'));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [doc.id, kind]);

  return (
    <Modal title={doc.name} onClose={onClose} widthClass="sm:max-w-[860px]">
      <div className="min-h-[50dvh] flex-1 overflow-auto bg-[#F4EEE2]">
        {loaded === null ? (
          <div className="m-5 h-64 animate-pulse rounded-lg bg-[#FAF6EE]" aria-busy="true" />
        ) : loaded === 'error' ? (
          <p className="p-6 text-[14.5px] text-[#6A6154]">{t('This document could not be opened.')}</p>
        ) : kind === 'image' ? (
          <img src={loaded.url} alt={doc.name} className="mx-auto max-h-[70dvh] w-auto max-w-full object-contain p-3" />
        ) : kind === 'pdf' ? (
          <iframe src={loaded.url} title={doc.name} className="h-[70dvh] w-full bg-white" />
        ) : (
          <pre className="whitespace-pre-wrap break-words p-5 font-mono text-[13px] leading-relaxed text-[#1F1A12]">{loaded.text}</pre>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[rgba(31,26,18,0.1)] px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-6">
        <p className="hidden text-[12.5px] text-[#6A6154] sm:block">{t('If the preview is blank, download the file to open it.')}</p>
        <div className="ml-auto flex gap-3">
          <button type="button" onClick={onClose} className="h-11 rounded-lg border border-[rgba(31,26,18,0.16)] px-5 text-[14.5px] hover:border-[#8F6A2A]">
            {t('Close')}
          </button>
          <button type="button" onClick={() => void downloadDocument(doc)} className="flex h-11 items-center gap-2 rounded-lg bg-[#8F6A2A] px-5 text-[14.5px] font-medium text-[#FFFDF8] hover:bg-[#7A5A22]">
            <Download className="h-4 w-4" aria-hidden />
            {t('Download')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
