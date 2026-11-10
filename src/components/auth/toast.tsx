'use client';

import { useEffect, useState } from 'react';

type ToastItem = { id: number; message: string };
const listeners = new Set<(t: ToastItem) => void>();
let seq = 0;

/** Show a small bottom-centre toast. Requires <Toaster /> to be mounted. */
export function toast(message: string) {
  const item = { id: ++seq, message };
  listeners.forEach((l) => l(item));
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    const add = (t: ToastItem) => {
      setItems((prev) => [...prev.slice(-2), t]);
      window.setTimeout(() => setItems((prev) => prev.filter((p) => p.id !== t.id)), 3600);
    };
    listeners.add(add);
    return () => {
      listeners.delete(add);
    };
  }, []);
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex flex-col items-center gap-2 px-4"
    >
      {items.map((t) => (
        <div
          key={t.id}
          className="nl-fade-up pointer-events-auto rounded-lg border border-[rgba(243,237,226,0.12)] bg-[#111724] px-4 py-3 text-[14px] text-[#F3EDE2] shadow-[0_12px_40px_rgba(0,0,0,0.4)]"
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
