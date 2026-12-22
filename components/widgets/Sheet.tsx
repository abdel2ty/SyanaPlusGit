'use client';
import { useEffect, useRef } from 'react';
import { LuX } from 'react-icons/lu';

// Native dialog: focus trap and Esc come for free.
export default function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  return <dialog ref={ref} className="wg sp" onClose={onClose} onClick={e => e.target === ref.current && onClose()}>
    <div className="wg-in"><header><h2>{title}</h2><button type="button" className="wg-x" aria-label="اقفل" onClick={onClose}><LuX/></button></header>{children}</div>
  </dialog>;
}
