'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  LuLayoutDashboard, LuWrench, LuClipboardPlus, LuPackage, LuUsers, LuSlidersHorizontal, LuChartColumn, LuLogOut,
  LuEllipsis, LuHouse, LuBadgeCheck, LuChevronRight, LuBellRing, LuTag, LuCalendarCheck, LuTimer, LuCpu, LuPhone, LuImages,
} from 'react-icons/lu';
import { db, isPreview } from '@/lib/db';
import Decisions from './Decisions';
import Logo from './Logo';
import AppMark from './AppMark';
import Install from './Install';
import { Loader } from './ui';

const OPEN = ['/', '/login', '/track', '/passport', '/estimate'];
const isOpen = (p: string) => OPEN.includes(p) || p.startsWith('/fault');

// Admin destinations. Primary tabs live in the bottom bar on phones; the rest open from «المزيد».
const MAIN: [string, string, React.ComponentType<any>][] = [
  ['/admin', 'اللوحة', LuLayoutDashboard],
  ['/tickets', 'الأجهزة', LuWrench],
  ['/tickets/new', 'استلام', LuClipboardPlus],
  ['/gallery', 'أعمالنا', LuImages],
];
const MORE: [string, string, React.ComponentType<any>][] = [
  ['/manage', 'الحجوزات والتقييمات', LuCalendarCheck],
  ['/reminders', 'تذكيرات النهارده', LuBellRing],
  ['/prices', 'جدول الأسعار', LuTag],
  ['/parts', 'المخزن', LuPackage],
  ['/customers', 'العملاء', LuUsers],
  ['/reports', 'التقارير', LuChartColumn],
  ['/settings', 'الإعدادات', LuSlidersHorizontal],
];
const PUB: [string, string, React.ComponentType<any>][] = [
  ['/', 'الرئيسية', LuHouse],
  ['/?tab=faults', 'الصيانة', LuCpu],
  ['/?tab=queue', 'دورك', LuTimer],
  ['/?tab=work', 'أعمالنا', LuBadgeCheck],
  ['/?tab=help', 'التواصل', LuPhone],
];

const nested = (p: string) => p === '/tickets/new' || (p.startsWith('/tickets/') && p !== '/tickets/new');

function PublicChrome({ children, sub }: { children: React.ReactNode; sub?: boolean }) {
  return <div className="pub">
    {!sub && <header className="pub-top">
      <Link href="/" aria-label="صيانة بلس — الرئيسية"><span className="wide-only"><Logo /></span><span className="phone-only"><AppMark /></span></Link>
      <nav className="pub-nav" aria-label="أقسام صيانة بلس">
        {PUB.map(([h, n]) => <Link key={h} href={h}>{n}</Link>)}
      </nav>
      <div className="pub-top-end"><Install /></div>
    </header>}
    <main key="pub" id="main" tabIndex={-1} className="pub-main">{children}</main>
    <nav className="pub-bottom" aria-label="التنقل الرئيسي">
      {PUB.map(([h, n, Ic]) => <Link key={h} href={h}><Ic aria-hidden="true" /><span>{n}</span></Link>)}
    </nav>
  </div>;
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(), router = useRouter();
  const open = isOpen(path);
  const [ok, setOk] = useState(false), [sheet, setSheet] = useState(false), [bye, setBye] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null), moreRef = useRef<HTMLButtonElement>(null);
  useEffect(() => setSheet(false), [path]);

  // «المزيد» behaves as a dialog: focus moves in, Tab stays inside, Escape closes, focus returns to the trigger.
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

  // Service worker: registered after load, cache warmed when the browser is idle.
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !navigator.serviceWorker) return;
    const c: any = (navigator as any).connection, light = c?.saveData || /(^|-)2g$/.test(c?.effectiveType || '');
    const start = () => navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(r => {
      if (light) return; const warm = () => r.active?.postMessage({ type: 'warm' });
      (window as any).requestIdleCallback ? (window as any).requestIdleCallback(warm, { timeout: 8000 }) : setTimeout(warm, 4000);
    }).catch(() => {});
    if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
  }, []);

  // Admin routes require a session; nothing of the admin page is rendered before that check passes.
  useEffect(() => {
    if (open) { setOk(false); return; }
    if (isPreview) { setOk(true); return; }
    let live = true;
    db.auth.getSession().then(({ data }) => { if (!live) return; data.session ? setOk(true) : router.replace('/login'); });
    return () => { live = false; };
  }, [path, open, router]);

  // View transitions for internal links (circle grows from the tap point).
  const pend = useRef<(() => void) | null>(null);
  useEffect(() => { pend.current?.(); pend.current = null; }, [path]);
  useEffect(() => {
    if (!open) return;
    const go = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
      const svt = (document as any).startViewTransition;
      if (!a || a.target || a.hasAttribute('download') || !svt || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const u = new URL(a.href);
      if (u.origin !== location.origin || u.pathname === '/' || (u.pathname === location.pathname && u.search === location.search)) return;
      e.preventDefault(); e.stopPropagation();
      const s = document.documentElement.style; s.setProperty('--vx', e.clientX + 'px'); s.setProperty('--vy', e.clientY + 'px');
      svt.call(document, () => new Promise<void>(res => { pend.current = res; router.push(u.pathname + u.search + u.hash); setTimeout(res, 900); }));
    };
    document.addEventListener('click', go, true); return () => document.removeEventListener('click', go, true);
  }, [router, open]);

  if (path === '/') return <>{children}</>;
  if (path === '/login') return <main id="main" tabIndex={-1}>{children}</main>;
  if (open) return <PublicChrome sub>{children}</PublicChrome>;
  if (!ok) return <Loader />;

  const isOn = (h: string) => h === '/tickets'
    ? path === '/tickets' || (path.startsWith('/tickets/') && path !== '/tickets/new')
    : path === h;
  const moreOn = MORE.some(([h]) => path === h);
  const out = async () => { await db.auth.signOut(); location.href = '/login'; };
  const back = path !== '/admin' && !['/tickets', '/gallery', '/manage', '/reminders', '/prices', '/parts', '/customers', '/reports', '/settings'].includes(path)
    ? <button type="button" className="adm-tool" aria-label="رجوع" onClick={() => router.back()}><LuChevronRight aria-hidden="true" /></button> : null;

  return <div className="app appshell">
    <aside className="adm-side" aria-label="قائمة الإدارة">
      <Link href="/admin" className="side-brand" aria-label="صيانة بلس — لوحة التحكم"><Logo /></Link>
      <nav className="side-nav" aria-label="القائمة الرئيسية">
        {MAIN.map(([h, t, Ic]) => <Link key={h} href={h} aria-current={isOn(h) ? 'page' : undefined}><Ic aria-hidden="true" />{t}</Link>)}
      </nav>
      <span className="side-label">المتابعة والإعدادات</span>
      <nav className="side-nav" aria-label="المزيد">
        {MORE.map(([h, t, Ic]) => <Link key={h} href={h} aria-current={path === h ? 'page' : undefined}><Ic aria-hidden="true" />{t}</Link>)}
      </nav>
      <div className="adm-side-foot">
        <Install />
        <nav className="side-nav" aria-label="الحساب">
          <Link href="/"><LuHouse aria-hidden="true" />صفحة العملاء</Link>
          <button type="button" className={'out' + (bye ? ' sure' : '')} onClick={() => bye ? out() : setBye(true)}><LuLogOut aria-hidden="true" />{bye ? 'تأكيد الخروج' : 'خروج'}</button>
        </nav>
      </div>
    </aside>

    <div className="adm-body">
      <header className="adm-top">
        {back}
        <Link href="/admin" aria-label="اللوحة"><AppMark /></Link>
        <Install />
      </header>
      <Decisions />
      <main key={path} id="main" tabIndex={-1} className="adm-main"><div className="route-in">{children}</div></main>
      <nav className="adm-bottom" aria-label="التنقل الرئيسي">
        {(MAIN.some(([h]) => isOn(h)) || moreOn) && <i className="nav-ink" aria-hidden="true" style={{ ['--i' as any]: moreOn ? MAIN.length : MAIN.findIndex(([h]) => isOn(h)) }} />}
        {MAIN.map(([h, t, Ic]) => <Link key={h} href={h} aria-current={isOn(h) ? 'page' : undefined}><Ic aria-hidden="true" /><span>{t}</span></Link>)}
        <button type="button" ref={moreRef} aria-haspopup="dialog" aria-expanded={sheet} aria-current={moreOn ? 'page' : undefined} onClick={() => setSheet(true)}><LuEllipsis aria-hidden="true" /><span>المزيد</span></button>
      </nav>
    </div>

    {sheet && <div className="sheet" onClick={() => setSheet(false)}>
      <div className="sheet-in" ref={sheetRef} role="dialog" aria-modal="true" aria-label="المزيد" onClick={e => e.stopPropagation()}>
        <i className="grab" aria-hidden="true" />
        <div className="launch-grid">
          {MORE.map(([h, t, Ic]) => <Link key={h} href={h} className={path === h ? 'on' : ''}><Ic aria-hidden="true" />{t}</Link>)}
          <Link href="/"><LuHouse aria-hidden="true" />صفحة العملاء</Link>
          <button type="button" className={'out' + (bye ? ' sure' : '')} onClick={() => bye ? out() : setBye(true)}><LuLogOut aria-hidden="true" />{bye ? 'تأكيد الخروج' : 'خروج'}</button>
        </div>
      </div>
    </div>}
  </div>;
}
