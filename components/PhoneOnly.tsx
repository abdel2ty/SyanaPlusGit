'use client';
import { useEffect, useState } from 'react';
import Logo from './Logo';
// Decided by the device screen, not the window, so phone landscape and printing are unaffected.
export default function PhoneOnly({ children }: { children: React.ReactNode }) {
  const [big, setBig] = useState<boolean | null>(null), [done, setDone] = useState(false);
  useEffect(() => { const f = () => setBig(Math.min(screen.width, screen.height) >= 600); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  if (big === null) return null;
  if (!big) return <>{children}</>;
  return <main className="gate"><Logo/><h1>افتح من موبايلك</h1>
    <p>صيانة بلس معمول للموبايل، عشان تتابع جهازك ودورك من إيدك.</p>
    <button onClick={() => navigator.clipboard?.writeText(location.origin).then(() => setDone(true))}>{done ? 'اتنسخ الرابط' : 'انسخ الرابط'}</button></main>;
}
