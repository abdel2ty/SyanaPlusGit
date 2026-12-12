'use client';
import { usePathname, useRouter } from 'next/navigation';
import { LuHouse, LuListOrdered, LuWrench, LuImages, LuPhone } from 'react-icons/lu';
const NAV = [['/', 'الرئيسية', LuHouse], ['/queue', 'الطابور', LuListOrdered], ['/services', 'الأعطال', LuWrench], ['/works', 'شغلنا', LuImages], ['/contact', 'كلّمنا', LuPhone]] as const;
export default function NavBar() {
  const path = usePathname(), router = useRouter(), i = NAV.findIndex(n => n[0] === path);
  if (i < 0) return null;
  return <div className="nb" role="navigation" aria-label="القائمة"><i aria-hidden="true" style={{ transform: `translateX(${-i * 100}%)` }}/>
    {NAV.map(([h, t, Ic]) => <button key={h} type="button" data-snd aria-current={path === h ? 'page' : undefined} onClick={() => router.push(h)}><Ic aria-hidden="true"/>{t}</button>)}</div>;
}
