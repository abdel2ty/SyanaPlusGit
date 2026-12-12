'use client';
import { useEffect, useState } from 'react';
import { LuSmartphone } from 'react-icons/lu';
import Logo from './Logo';
// Decided by the device screen, not the window, so phone landscape and printing are unaffected.
export default function PhoneOnly({ children }: { children: React.ReactNode }) {
  const [big, setBig] = useState<boolean | null>(null), [done, setDone] = useState(false);
  useEffect(() => { const f = () => setBig(Math.min(screen.width, screen.height) >= 600); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  if (big === null) return null;
  if (!big) return <>{children}</>;
  return <main className="gate"><Logo/><div className="gate-mat"><LuSmartphone aria-hidden="true"/></div>
    <h1>افتح صيانة بلس من موبايلك</h1>
    <p>التطبيق معمول للموبايل بس: متابعة جهازك ودورك وإشعارات حالته بتبقى معاك في إيدك وإنت في أي مكان.</p>
    <button onClick={() => navigator.clipboard?.writeText(location.origin).then(() => setDone(true))}>{done ? 'اتنسخ الرابط' : 'انسخ الرابط وابعته لموبايلك'}</button></main>;
}
