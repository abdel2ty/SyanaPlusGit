'use client';
import dynamic from 'next/dynamic';
import { createPortal } from 'react-dom';
import { useRef, useState } from 'react';
import { LuScanSearch, LuX } from 'react-icons/lu';
import { diagOf } from '@/lib/diagnosis';
import FaultBody from './FaultBody';

const Widget = dynamic(() => import('./PhoneLab').then(m => m.Widget), { ssr: false });
const webgl = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };

// The button the customer sees once the technician has picked the fault: it opens the 3D phone with that part in red.
export default function SeeFault({ slug, device, ask }: { slug?: string | null; device: string; ask: (text: string) => string }) {
  const d = diagOf(slug), btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false), [origin, setOrigin] = useState({ x: '50%', y: '50%' });
  if (!d) return null;
  const show = () => { const r = btn.current?.getBoundingClientRect(); if (r) setOrigin({ x: r.left + r.width / 2 + 'px', y: r.top + r.height / 2 + 'px' }); setOpen(true); };
  return <>
    <button ref={btn} type="button" className="see-fault" onClick={show}>
      <span className="sf-ic"><LuScanSearch aria-hidden="true" /></span>
      <span className="sf-tx"><b>شوف العيب بنفسك</b><small>العطل: {d.title}</small></span>
    </button>
    {open && createPortal(webgl()
      ? <Widget ask={ask} device={device} origin={origin} fault={d} onClose={() => setOpen(false)} />
      : <div className="sf-sheet" role="dialog" aria-modal="true" onClick={() => setOpen(false)}><div onClick={e => e.stopPropagation()}>
          <button type="button" className="pl-x" onClick={() => setOpen(false)} aria-label="إغلاق"><LuX aria-hidden="true" /></button>
          <FaultBody d={d} ask={ask} device={device} /></div></div>, document.body)}
  </>;
}
