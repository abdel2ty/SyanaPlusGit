'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Logo from './Logo';

// First paint of the public home: the mark on a calm light surface, then it lifts by itself (or on a tap).
// Kept short so returning visitors get to their device quickly; hidden entirely with reduced motion.
export default function Intro() {
  const path = usePathname(), [start] = useState(path), [step, setStep] = useState(0);
  const lift = () => { setStep(s => s || 1); (window as any).ixDone = true; dispatchEvent(new Event('ixdone')); };
  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm) { setStep(2); (window as any).ixDone = true; dispatchEvent(new Event('ixdone')); return; }
    const a = setTimeout(lift, 420), b = setTimeout(() => setStep(2), 760);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  if (start !== '/' || step === 2) return null;
  return <div className={'ix' + (step ? ' out' : '')} role="img" aria-label="صيانة بلس" onClick={lift}>
    <i aria-hidden="true" />
    <div><Logo /></div>
  </div>;
}
