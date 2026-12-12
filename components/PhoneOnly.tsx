'use client';
import { useEffect, useState } from 'react';
import Art from './Art';
import Logo from './Logo';
// Decided by the device screen, not the window, so phone landscape and printing are unaffected.
export default function PhoneOnly({ children }: { children: React.ReactNode }) {
  const [big, setBig] = useState<boolean | null>(null), [done, setDone] = useState(false);
  useEffect(() => { const f = () => setBig(Math.min(screen.width, screen.height) >= 600); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  if (big === null) return null;
  if (!big) return <>{children}</>;
  return <main className="gate">
    <div className="gate-txt"><Logo/>
      <h1>مكاننا على موبايلك</h1>
      <p>صيانة بلس معمول للموبايل: الموبايل اللي بتصلّحه وبتتابعه هو نفسه اللي بتفتح منه.</p>
      <ol><li>افتح المتصفح على موبايلك</li><li>اكتب عنوان الموقع أو ابعت الرابط لنفسك</li><li>ثبّته على الشاشة الرئيسية وتابع دورك</li></ol>
      <button onClick={() => navigator.clipboard?.writeText(location.origin).then(() => setDone(true))}>{done ? 'اتنسخ الرابط' : 'انسخ الرابط'}</button></div>
    <div className="gate-phone"><Art/></div>
  </main>;
}
