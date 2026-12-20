'use client';
import { useEffect, useRef, useState } from 'react';
import { LuImage, LuX } from 'react-icons/lu';
import { cld } from '@/lib/cloud';

const light = () => { const c = (navigator as any).connection; return !!(c?.saveData || /(^|-)2g$/.test(c?.effectiveType || '')); };

/** Small square thumbnail (240 px copy, lazy). With Data Saver or 2G the picture is only fetched after a tap. */
export function Thumb({ src, alt, onOpen }: { src: string; alt: string; onOpen: (u: string, alt: string) => void }) {
  const [wait, setWait] = useState(false), [bad, setBad] = useState(false);
  useEffect(() => { setWait(light()); }, []);
  if (bad) return null;
  return <button type="button" className="px-thumb" aria-label={'تكبير الصورة: ' + alt} onClick={() => wait ? setWait(false) : onOpen(src, alt)}>
    {wait ? <span className="px-thumb-ph"><LuImage aria-hidden="true"/>اضغط لتحميل الصورة</span>
      : <img src={cld(src, 240, true)} alt={alt} loading="lazy" decoding="async" width={120} height={120} onError={() => setBad(true)}/>}
  </button>;
}

/** Full-size view. Escape or a tap closes it and focus goes back to the thumbnail. */
export function Lightbox({ photo, onClose }: { photo: { src: string; alt: string } | null; onClose: () => void }) {
  const x = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!photo) return; const prev = document.activeElement as HTMLElement | null; x.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'Tab') { e.preventDefault(); x.current?.focus(); } };
    document.addEventListener('keydown', key); return () => { document.removeEventListener('keydown', key); prev?.focus(); };
  }, [photo]);
  if (!photo) return null;
  return <div className="px-lb" role="dialog" aria-modal="true" aria-label="عرض الصورة" onClick={onClose}>
    <button ref={x} type="button" className="px-lb-x" aria-label="إغلاق" onClick={onClose}><LuX aria-hidden="true"/></button>
    <img src={cld(photo.src, 1100)} alt={photo.alt} onClick={e => e.stopPropagation()}/></div>;
}
