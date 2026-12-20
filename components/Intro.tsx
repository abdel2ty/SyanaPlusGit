'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Logo from './Logo';
// Rendered on the server inside the layout, so it is the very first thing painted. It lifts by itself.
export default function Intro() {
  const path = usePathname(), [start] = useState(path), [step, setStep] = useState(0);
  const lift = () => { setStep(s => s || 1); (window as any).ixDone = true; dispatchEvent(new Event('ixdone')); };
  useEffect(() => {
    // On a big screen the site opens inside the phone frame, and the frame plays the intro itself.
    const top = (() => { try { return window.self === window.top; } catch { return false; } })();
    if (top && Math.min(screen.width, screen.height) >= 600) { setStep(2); return; }
    // With reduced motion there is nothing to watch, so the intro leaves almost at once.
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const a = setTimeout(lift, calm ? 150 : 2200), b = setTimeout(() => setStep(2), calm ? 450 : 3300);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  if (start !== '/' || step === 2) return null;
  // A tap skips it (people open the page to check their device, not to watch the logo).
  return <div className={'ix' + (step ? ' out' : '')} role="img" aria-label="صيانة بلس" onClick={lift}><i aria-hidden="true"/><div><Logo/></div></div>;
}
