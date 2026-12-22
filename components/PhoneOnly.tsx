'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import PhoneStage from './PhoneStage';
// The customer pages are built for phones. On big screens they are no longer blocked: they open inside a 3D phone (PhoneStage), as an
// iframe, so the phone styles stay exactly as they are. The admin screens (login included) have their own desktop and tablet layout and are never framed.
const customerPage = (p: string) => p === '/' || p === '/track' || p === '/passport' || p === '/estimate' || ['/tools', '/book', '/reviews', '/shop'].includes(p) || p.startsWith('/fault');
const framed = () => { try { return window.self !== window.top; } catch { return true; } };
// Decided by the device screen, not the window, so phone landscape and printing are unaffected.
export default function PhoneOnly({ children }: { children: React.ReactNode }) {
  const path = usePathname(), [big, setBig] = useState(false), [inside, setInside] = useState(false);
  useEffect(() => {
    // The page running inside the phone frame is the normal phone page: never frame it again.
    if (framed()) { setInside(true); document.documentElement.classList.add('in-phone'); return; }
    const f = () => setBig(Math.min(screen.width, screen.height) >= 600); f(); addEventListener('resize', f); return () => removeEventListener('resize', f);
  }, []);
  if (inside || !big || !customerPage(path)) return <>{children}</>;
  return <PhoneStage src={location.pathname + location.search + location.hash} />;
}
