'use client';
import { useEffect, useState } from 'react';
import Logo from './Logo';
// Decided by the device screen, not the window, so phone landscape and printing are unaffected.
export default function PhoneOnly({ children }: { children: React.ReactNode }) {
  const [big, setBig] = useState<boolean | null>(null), [done, setDone] = useState(false);
  useEffect(() => { const f = () => setBig(Math.min(screen.width, screen.height) >= 600); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  if (big === null) return null;
  if (!big) return <>{children}</>;
  return <main className="gate"><section className="gate-card">
    <Logo/>
    <svg className="gate-ph" viewBox="0 0 120 200" aria-hidden="true"><rect x="22" y="6" width="76" height="188" rx="16" fill="#fff" stroke="currentColor" strokeWidth="5"/><rect x="34" y="26" width="52" height="132" rx="6" fill="currentColor" opacity=".12"/><path d="M60 62v52M42 90h36" stroke="currentColor" strokeWidth="7" strokeLinecap="round"/><circle cx="60" cy="176" r="5" fill="currentColor"/></svg>
    <h1>الموقع ده مصمَّم للموبايل</h1>
    <p>افتحه من تليفونك وتابع جهازك ودورك في الطابور خطوة بخطوة.</p>
    <code className="gate-url" dir="ltr">{location.host}</code>
    <button type="button" onClick={() => navigator.clipboard?.writeText(location.origin).then(() => setDone(true))}>{done ? 'اتنسخ الرابط ✓' : 'انسخ الرابط وابعته لموبايلك'}</button>
  </section></main>;
}
