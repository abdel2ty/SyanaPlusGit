'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LuHouse, LuListOrdered, LuWrench, LuImages, LuPhone } from 'react-icons/lu';
import { AR, wa } from '@/lib/db';
import { toast, notify } from '@/lib/fx';
import { useQueue } from '@/lib/useQueue';
import { useShop } from '@/lib/shop';
import { useReveal } from './useReveal';
import Logo from './Logo';

const NAV = [['/', 'الرئيسية', LuHouse], ['/queue', 'الطابور', LuListOrdered], ['/services', 'الأعطال', LuWrench], ['/works', 'شغلنا', LuImages], ['/contact', 'كلّمنا', LuPhone]] as const;
type Ctx = ReturnType<typeof useQueue> & { mine: string; save: (r: string) => void; me: any; device: string; saveDevice: (v: string) => void; shop: ReturnType<typeof useShop>; ask: (t: string) => string };
// Shared frame for the customer pages: header, bottom bar, the saved receipt and status alerts.
export default function Client({ children, hold }: { children: (c: Ctx) => React.ReactNode; hold?: boolean }) {
  const q = useQueue(), shop = useShop(), path = usePathname();
  const [mine, setMine] = useState(''), [device, setDevice] = useState(''), before = useRef('');
  useEffect(() => { try { setMine(localStorage.getItem('myRef') || ''); setDevice(localStorage.getItem('myDevice') || ''); } catch {} }, []);
  const save = (v: string) => { setMine(v); try { localStorage.setItem('myRef', v); } catch {} };
  const saveDevice = (v: string) => { setDevice(v); try { localStorage.setItem('myDevice', v); } catch {} };
  const me = q.rows?.find(r => r.ref === mine);
  useEffect(() => { const now = me ? me.ref + me.status : ''; if (me && before.current.startsWith(me.ref) && before.current !== now) { toast('حالة جهازك اتغيرت: ' + AR[me.status]); notify('جهازك: ' + AR[me.status], me.device); } before.current = now; }, [me?.ref, me?.status]);
  useReveal([path, q.rows?.length, hold, !!me]);
  return <div className="site">
    <header className="topbar"><Logo/></header>
    {q.failed && <p role="alert" className="fail">مقدرناش نحدّث، هنجرب تاني لوحدنا.</p>}
    {children({ ...q, mine, save, me, device, saveDevice, shop, ask: t => wa(shop.whatsapp, t) })}
    <nav className="pnav" aria-label="القائمة">{NAV.map(([h, t, Ic]) => <Link key={h} href={h} aria-current={path === h ? 'page' : undefined}><span><Ic aria-hidden="true"/></span>{t}</Link>)}</nav>
  </div>;
}
