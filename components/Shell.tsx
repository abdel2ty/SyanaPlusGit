'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LuLayoutDashboard, LuWrench, LuClipboardPlus, LuPackage, LuUsers, LuSlidersHorizontal, LuChartColumn, LuLogOut, LuEllipsis, LuHouse, LuBadgeCheck, LuChevronRight, LuBellRing, LuTag } from 'react-icons/lu';
import { db } from '@/lib/db';
import Decisions from './Decisions';
import Logo from './Logo';
import Install from './Install';
import { Loader } from './ui';
// Admin uses the same navigation as the customer page; extra pages live in the launcher sheet.
const more = [['/manage','الحجوزات والمتجر',LuTag],['/reminders','تذكيرات النهارده',LuBellRing],['/prices','جدول الأسعار',LuTag],['/parts','المخزن',LuPackage],['/customers','العملاء',LuUsers],['/reports','التقارير',LuChartColumn],['/settings','الإعدادات',LuSlidersHorizontal]] as const;
const nested = (p:string) => p==='/tickets/new' || (p.startsWith('/tickets/') && p!=='/tickets/new');
export default function Shell({children}:{children:React.ReactNode}) {
  const path = usePathname(), router = useRouter();
  const open = ['/','/login','/track','/passport','/estimate','/tools','/book','/reviews','/shop'].includes(path) || path.startsWith('/fault');
  const [splash,setSplash] = useState(true);
  useEffect(() => { const id = setTimeout(()=>setSplash(false),450); return () => clearTimeout(id); }, []);
  const [ok,setOk] = useState(false), [sheet,setSheet] = useState(false), [bye,setBye] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null), moreRef = useRef<HTMLButtonElement>(null);
  useEffect(() => setSheet(false), [path]);
  // The "more" sheet behaves as a dialog: focus moves in, Tab stays inside, Escape closes, focus goes back to the button.
  useEffect(() => {
    if (!sheet) { setBye(false); return; }
    const el = sheetRef.current; el?.querySelector<HTMLElement>('a,button')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return setSheet(false);
      if (e.key !== 'Tab' || !el) return;
      const f = [...el.querySelectorAll<HTMLElement>('a[href],button:not([disabled])')], first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); moreRef.current?.focus(); };
  }, [sheet]);
  // Signing out asks for a second tap, which lapses by itself.
  useEffect(() => { if (!bye) return; const id = setTimeout(() => setBye(false), 4000); return () => clearTimeout(id); }, [bye]);
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !navigator.serviceWorker) return;
    // Register after the page has loaded, then let the worker fill the offline cache when the browser is idle.
    const c: any = (navigator as any).connection, light = c?.saveData || /(^|-)2g$/.test(c?.effectiveType || '');
    const start = () => navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(r => {
      if (light) return; const warm = () => r.active?.postMessage({ type: 'warm' });
      (window as any).requestIdleCallback ? (window as any).requestIdleCallback(warm, { timeout: 8000 }) : setTimeout(warm, 4000); }).catch(() => {});
    if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
  }, []);
  useEffect(() => { if (!open) db.auth.getSession().then(({data}) => data.session ? setOk(true) : router.replace('/login')); }, [path]);
  const tabsRef = useRef<HTMLDivElement>(null), [ind,setInd] = useState({x:0,w:0});
  useEffect(() => { const fit = () => { const b = tabsRef.current?.querySelector<HTMLElement>('[aria-current=true]'); setInd(b ? {x:b.offsetLeft,w:b.offsetWidth} : {x:0,w:0}); };
    fit(); addEventListener('resize',fit); (document as any).fonts?.ready.then(fit); return () => removeEventListener('resize',fit); }, [path, ok, splash]);
  const pend = useRef<(() => void) | null>(null);
  useEffect(() => { pend.current?.(); pend.current = null; }, [path]);
  useEffect(() => {
    // Internal links open the next page as a circle growing from the tap point (where the browser supports view transitions).
    const go = (e: MouseEvent) => {
      if (!open || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
      const svt = (document as any).startViewTransition;
      if (!a || a.target || a.hasAttribute('download') || !svt || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const u = new URL(a.href); if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      e.preventDefault(); e.stopPropagation();
      const s = document.documentElement.style; s.setProperty('--vx', e.clientX + 'px'); s.setProperty('--vy', e.clientY + 'px');
      const show = () => svt.call(document, () => new Promise<void>(res => { pend.current = res; router.push(u.pathname + u.search + u.hash); setTimeout(res, 900); }));
      if (!a.closest('.tiles')) return show();
      router.prefetch(u.pathname); a.classList.add('tapped'); setTimeout(() => { a.classList.remove('tapped'); show(); }, 420);
    };
    document.addEventListener('click', go, true); return () => document.removeEventListener('click', go, true);
  }, [router, open]);
  if (splash && path !== '/') return <Loader/>;
  if (open) return <main key={path} id="main" tabIndex={-1} className={path==='/' ? 'site-main' : undefined}>{path!=='/' && !path.startsWith('/fault') && <div className="inst-row"><Install/></div>}{children}</main>;
  if (!ok) return <Loader/>;
  const isOn = (h:string) => h==='/tickets' ? path==='/tickets' || (path.startsWith('/tickets/') && path!=='/tickets/new') : path===h;
  const moreOn = more.some(([h]) => path===h);
  const out = async () => { await db.auth.signOut(); location.href='/login'; };
  const tabs = [['/admin','اللوحة',LuLayoutDashboard],['/tickets','الأجهزة',LuWrench],['/tickets/new','استلام',LuClipboardPlus],['/gallery','أعمالنا',LuBadgeCheck]] as const;
  return <div className="app appshell site">
    <header className="topbar">
      {nested(path) && <button type="button" className="adm-tool" aria-label="رجوع" onClick={() => router.back()}><LuChevronRight aria-hidden="true"/></button>}
      <Link href="/admin" aria-label="اللوحة"><Logo/></Link><span className="grow"/><Install/>
      <div className="tabs" ref={tabsRef} role="navigation" aria-label="القائمة الرئيسية"><i className="tab-ind" aria-hidden="true" style={{ width: ind.w, transform: `translateX(${ind.x}px)` }}/>
        {tabs.map(([h,t,Ic]) => <button type="button" className="tab" key={h} aria-current={isOn(h)} onClick={() => router.push(h)}><Ic aria-hidden="true"/><span className="tab-t">{t}</span></button>)}
        <button type="button" className="tab" ref={moreRef} aria-current={moreOn} aria-haspopup="dialog" aria-expanded={sheet} onClick={() => setSheet(true)}><LuEllipsis aria-hidden="true"/><span className="tab-t">المزيد</span></button>
      </div>
    </header>
    <Decisions/>
    <main key={path} id="main" tabIndex={-1}>{children}</main>
    {sheet && <div className="sheet" onClick={() => setSheet(false)}><div className="sheet-in launch" ref={sheetRef} role="dialog" aria-modal="true" aria-label="المزيد" onClick={e => e.stopPropagation()}>
      <i className="grab" aria-hidden="true"/>
      <div className="launch-grid">
        {more.map(([h,t,Ic]) => <Link key={h} href={h} className={path===h?'on':''}><span><Ic aria-hidden="true"/></span>{t}</Link>)}
        <Link href="/"><span><LuHouse aria-hidden="true"/></span>صفحة العملاء</Link>
        <button type="button" className={'tab out' + (bye ? ' sure' : '')} onClick={() => bye ? out() : setBye(true)}><span><LuLogOut aria-hidden="true"/></span>{bye ? 'تأكيد الخروج' : 'خروج'}</button>
      </div></div></div>}
  </div>;
}
