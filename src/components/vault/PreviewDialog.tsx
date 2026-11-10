'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { api, type VaultDocument } from '@/lib/api';
import { useT } from '@/lib/i18n/locale';
import { typeOf } from '@/lib/vault/files';
import { downloadDocument } from './download';
import { Skeleton } from '@/components/primitives/Skeleton';
import { buttonClass } from '@/components/primitives/styles';
import { Modal } from '@/components/primitives/Modal';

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
      <div className="min-h-[50dvh] flex-1 overflow-auto bg-sunk">
        {loaded === null ? (
          <div role="status" aria-label={t('Loading')} className="p-5"><Skeleton className="h-64 w-full rounded-panel" /></div>
        ) : loaded === 'error' ? (
          <p className="p-6 text-small text-muted">{t('This document could not be opened.')}</p>
        ) : kind === 'image' ? (
          <img src={loaded.url} alt={doc.name} className="mx-auto max-h-[70dvh] w-auto max-w-full object-contain p-3" />
        ) : kind === 'pdf' ? (
          <iframe src={loaded.url} title={doc.name} className="h-[70dvh] w-full bg-raised" />
        ) : (
          <pre className="whitespace-pre-wrap break-words p-5 font-mono text-caption leading-relaxed text-ink">{loaded.text}</pre>
        )}
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line-soft px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-6">
        <p className="hidden text-caption text-muted sm:block">{t('If the preview is blank, download the file to open it.')}</p>
        <div className="ml-auto flex gap-3">
          <button type="button" onClick={onClose} className={buttonClass({ variant: 'secondary', size: 'md' })}>
            {t('Close')}
          </button>
          <button type="button" onClick={() => void downloadDocument(doc)} className={buttonClass({ size: 'md' })}>
            <Download className="h-4 w-4" aria-hidden />
            {t('Download')}
          </button>
        </div>
      </div>
    </Modal>
  );
}
