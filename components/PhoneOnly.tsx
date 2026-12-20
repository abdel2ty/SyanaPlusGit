'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
// The customer pages are built for phones; the admin screens (login included) have a full desktop and tablet layout and are never gated.
const customerPage = (p: string) => p === '/' || p === '/track' || p === '/passport' || p === '/estimate' || p.startsWith('/fault');
// Decided by the device screen, not the window, so phone landscape and printing are unaffected.
export default function PhoneOnly({ children }: { children: React.ReactNode }) {
  const path = usePathname(), [big, setBig] = useState(false), [done, setDone] = useState(false);
  useEffect(() => { const f = () => setBig(Math.min(screen.width, screen.height) >= 600); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  if (!big || !customerPage(path)) return <>{children}</>;
  const copy = () => { const url = location.origin + path; (navigator.clipboard?.writeText(url) ?? Promise.reject()).then(() => setDone(true), () => setDone(false)); };
  return <main className="gate" id="main">
    <h1>الموقع ده معمول للموبايل</h1>
    <p>افتحه من تليفونك عشان تتابع جهازك ودورك.</p>
    <p className="gate-url"><bdi dir="ltr">{typeof location !== 'undefined' ? location.host : ''}</bdi></p>
    <button type="button" onClick={copy}>{done ? 'اتنسخ الرابط ✓' : 'انسخ الرابط'}</button>
    <span className="sr-only" role="status">{done ? 'اتنسخ الرابط' : ''}</span>
  </main>;
}
