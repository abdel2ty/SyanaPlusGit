'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LuLayoutDashboard, LuWrench, LuClipboardPlus, LuPackage, LuUsers, LuSlidersHorizontal, LuChartColumn, LuVolume2, LuVolumeX, LuLogOut, LuEllipsis, LuHouse, LuImages, LuChevronRight } from 'react-icons/lu';
import { db } from '@/lib/db';
import { sound } from '@/lib/fx';
import Decisions from './Decisions';
import Logo from './Logo';
import Install from './Install';
import { Loader } from './ui';
// Admin uses the same navigation as the customer page; extra pages live in the launcher sheet.
const more = [['/parts','المخزن',LuPackage],['/customers','العملاء',LuUsers],['/reports','التقارير',LuChartColumn],['/settings','الإعدادات',LuSlidersHorizontal]] as const;
const nested = (p:string) => p==='/tickets/new' || (p.startsWith('/tickets/') && p!=='/tickets/new');
export default function Shell({children}:{children:React.ReactNode}) {
  const path = usePathname(), router = useRouter();
  const open = ['/','/login','/track'].includes(path) || path.startsWith('/fault');
  const [splash,setSplash] = useState(true);
  useEffect(() => { const id = setTimeout(()=>setSplash(false),1400); return () => clearTimeout(id); }, []);
  const [ok,setOk] = useState(false), [mute,setMute] = useState(false), [sheet,setSheet] = useState(false);
  useEffect(() => setSheet(false), [path]);
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !navigator.serviceWorker) return;
    // Register after the page has loaded, then let the worker fill the offline cache when the browser is idle.
    const c: any = (navigator as any).connection, light = c?.saveData || /(^|-)2g$/.test(c?.effectiveType || '');
    const start = () => navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(r => {
      if (light) return; const warm = () => r.active?.postMessage({ type: 'warm', audio: c?.effectiveType === '4g' });
      (window as any).requestIdleCallback ? (window as any).requestIdleCallback(warm, { timeout: 8000 }) : setTimeout(warm, 4000); }).catch(() => {});
    if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
  }, []);
  useEffect(() => { setMute(!!localStorage.getItem('mute'));
    // Sound only on main actions: [data-snd] elements and form submit buttons.
    const tap = (e:any) => { const el = e.target.closest('[data-snd],form button:not([type=button])'); if (el) sound(el.dataset.snd || 'tap'); };
    addEventListener('click', tap); return () => removeEventListener('click', tap); }, []);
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
      e.preventDefault(); e.stopPropagation(); if (a.dataset.snd !== undefined) sound((a.dataset.snd as any) || 'tap');
      const s = document.documentElement.style; s.setProperty('--vx', e.clientX + 'px'); s.setProperty('--vy', e.clientY + 'px');
      const show = () => svt.call(document, () => new Promise<void>(res => { pend.current = res; router.push(u.pathname + u.search + u.hash); setTimeout(res, 900); }));
      if (!a.closest('.tiles')) return show();
      router.prefetch(u.pathname); a.classList.add('tapped'); setTimeout(() => { a.classList.remove('tapped'); show(); }, 420);
    };
    document.addEventListener('click', go, true); return () => document.removeEventListener('click', go, true);
  }, [router, open]);
  if (splash && path !== '/') return <Loader/>;
  if (open) return <main key={path} className={path==='/' ? 'site-main' : undefined}>{path!=='/' && !path.startsWith('/fault') && <div className="inst-row"><Install/></div>}{children}</main>;
  if (!ok) return <Loader/>;
  const MuteIcon = mute ? LuVolumeX : LuVolume2;
  const isOn = (h:string) => h==='/tickets' ? path==='/tickets' || (path.startsWith('/tickets/') && path!=='/tickets/new') : path===h;
  const moreOn = more.some(([h]) => path===h);
  const toggleMute = () => { mute ? localStorage.removeItem('mute') : localStorage.setItem('mute','1'); setMute(!mute); };
  const out = async () => { await db.auth.signOut(); location.href='/login'; };
  const tabs = [['/admin','اللوحة',LuLayoutDashboard],['/tickets','الأجهزة',LuWrench],['/tickets/new','استلام',LuClipboardPlus],['/gallery','قبل وبعد',LuImages]] as const;
  return <div className="app appshell site">
    <header className="topbar">
      {nested(path) && <button type="button" className="adm-tool" aria-label="رجوع" onClick={() => router.back()}><LuChevronRight aria-hidden="true"/></button>}
      <Link href="/admin" aria-label="اللوحة"><Logo/></Link><span className="grow"/><Install/>
      <button type="button" className="adm-tool" aria-label={mute?'تشغيل الصوت':'كتم الصوت'} onClick={toggleMute}><MuteIcon aria-hidden="true"/></button>
      <div className="tabs" ref={tabsRef} role="navigation" aria-label="القائمة الرئيسية"><i className="tab-ind" aria-hidden="true" style={{ width: ind.w, transform: `translateX(${ind.x}px)` }}/>
        {tabs.map(([h,t,Ic]) => <button type="button" className="tab" key={h} aria-current={isOn(h)} onClick={() => router.push(h)}><Ic aria-hidden="true"/><span className="tab-t">{t}</span></button>)}
        <button type="button" className="tab" aria-current={moreOn} onClick={() => setSheet(true)}><LuEllipsis aria-hidden="true"/><span className="tab-t">المزيد</span></button>
      </div>
    </header>
    <Decisions/>
    <main key={path}>{children}</main>
    {sheet && <div className="sheet" onClick={() => setSheet(false)}><div className="sheet-in launch" onClick={e => e.stopPropagation()}>
      <i className="grab" aria-hidden="true"/>
      <div className="launch-grid">
        {more.map(([h,t,Ic]) => <Link key={h} href={h} className={path===h?'on':''}><span><Ic aria-hidden="true"/></span>{t}</Link>)}
        <Link href="/"><span><LuHouse aria-hidden="true"/></span>صفحة العملاء</Link>
        <button type="button" className="tab" onClick={toggleMute}><span><MuteIcon aria-hidden="true"/></span>{mute?'تشغيل الصوت':'كتم الصوت'}</button>
        <button type="button" className="tab out" onClick={out}><span><LuLogOut aria-hidden="true"/></span>خروج</button>
      </div></div></div>}
  </div>;
}
