'use client';
import { useEffect, useRef } from 'react';

export default function Sheet({ title, sub, onClose, children }: { title: string; sub: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  // close events of nested dialogs bubble in React, so only react to our own
  return <dialog ref={ref} className="wg" aria-label={title} onClose={e => e.target === ref.current && onClose()} onClick={e => e.target === ref.current && onClose()}>
    <div className="wg-in"><header className="wg-head"><div><h2>{title}</h2><p>{sub}</p></div>
      <button type="button" className="wg-x" aria-label="اقفل" onClick={onClose}><span/></button></header>{children}</div>
  </dialog>;
}
