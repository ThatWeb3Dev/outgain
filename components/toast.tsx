'use client';
import { useEffect, useState } from 'react';

type T = { id: number; text: string; kind: 'info' | 'error' };
let push: ((t: T) => void) | null = null;
let n = 0;

export function toast(text: string, kind: 'info' | 'error' = 'info') {
  push?.({ id: ++n, text, kind });
}

export function Toaster() {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    push = (t) => {
      setItems((xs) => [...xs, t]);
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== t.id)), 5000);
    };
    return () => { push = null; };
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[60] flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className={`toast-in pointer-events-auto rounded-2xl px-4 py-3 text-[15px] shadow-[0_12px_40px_-12px_rgba(16,24,38,.45)] ${t.kind === 'error' ? 'bg-loss text-white' : 'bg-night text-white ring-1 ring-white/15'}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}
