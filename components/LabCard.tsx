'use client';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import { LuChevronLeft } from 'react-icons/lu';
// A still card: the 3D engine is downloaded and started only when the visitor taps it.
const Widget = dynamic(() => import('./PhoneLab').then(m => m.Widget), { ssr: false });
export default function LabCard({ ask, device }: { ask: (t: string) => string; device: string }) {
  const [origin, setOrigin] = useState<{ x: string; y: string } | null>(null);
  return <>
    <button type="button" className="lab" data-snd onClick={e => setOrigin({ x: e.clientX + 'px', y: e.clientY + 'px' })}>
      <span className="lab-t"><b>شوف موبايلك من جوه</b><small>لفّه وفكّه قطعة قطعة<LuChevronLeft aria-hidden="true"/></small></span>
      <span className="lab-mat" aria-hidden="true"><i/></span></button>
    {origin && createPortal(<Widget ask={ask} device={device} origin={origin} onClose={() => setOrigin(null)}/>, document.body)}
  </>;
}
