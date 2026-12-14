'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Logo from './Logo';
// Rendered on the server inside the layout, so it is the very first thing painted. It lifts by itself.
export default function Intro() {
  const path = usePathname(), [start] = useState(path), [step, setStep] = useState(0);
  useEffect(() => {
    const a = setTimeout(() => { setStep(1); (window as any).ixDone = true; dispatchEvent(new Event('ixdone')); }, 2200), b = setTimeout(() => setStep(2), 3300);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  if (start !== '/' || step === 2) return null;
  return <div className={'ix' + (step ? ' out' : '')} aria-label="صيانة بلس"><i aria-hidden="true"/><div><Logo/></div></div>;
}
