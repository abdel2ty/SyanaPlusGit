'use client';
import { useEffect, useState } from 'react';
// Decided by the device screen, not the window, so phone landscape and printing are unaffected.
export default function PhoneOnly({ children }: { children: React.ReactNode }) {
  const [big, setBig] = useState<boolean | null>(null), [done, setDone] = useState(false);
  useEffect(() => { const f = () => setBig(Math.min(screen.width, screen.height) >= 600); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  if (big === null) return null;
  if (!big) return <>{children}</>;
  return <main className="gate">
    <h1>الموقع ده معمول للموبايل</h1>
    <p>افتحه من تليفونك عشان تتابع جهازك ودورك في الطابور.</p>
    <button type="button" onClick={() => navigator.clipboard?.writeText(location.origin).then(() => setDone(true))}>{done ? 'اتنسخ الرابط' : 'انسخ الرابط'}</button>
  </main>;
}
