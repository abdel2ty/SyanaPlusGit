'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuStore, LuTicket, LuHouse, LuTimer, LuPhone, LuChevronLeft, LuBadgeCheck, LuCpu, LuHand, LuArrowLeft } from 'react-icons/lu';
import { AR, wa, num } from '@/lib/db';
import { toast, notify } from '@/lib/fx';
import { useQueue } from '@/lib/useQueue';
import { Loader, PageHero } from '@/components/ui';
import { useReveal } from '@/components/useReveal';
import { useShop } from '@/lib/shop';
import dynamic from 'next/dynamic';
import Mat from '@/components/Mat';
import Logo from '@/components/Logo';
import AppMark from '@/components/AppMark';
import Tracker from '@/components/Tracker';
import Home from '@/components/Home';
import Social from '@/components/Social';
import Place from '@/components/Place';
import Tour from '@/components/Tour';
import { partMsg, quick, hello } from '@/lib/msgs';
import Anatomy from '@/components/Anatomy';
import Queue from '@/components/Queue';
import Gallery from '@/components/Gallery';
import Offline, { useOnline } from '@/components/Offline';
import Install from '@/components/Install';
import SeeFault from '@/components/SeeFault';
import { diagOf, SHOW_FAULT_WHEN } from '@/lib/diagnosis';

const STAGES = [['received','diagnosing'],['awaiting_approval','queued','awaiting_parts'],['in_progress'],['testing'],['ready']];
const FAULTS: [string, string, string][] = [
  ['الشاشة', 'M7 2h10v20H7zM9 6l4 5-3 3 4 4', 'screen'],
  ['البطارية', 'M7 5h10v17H7zM10 2h4v3M13 9l-3 5h4l-3 5', 'battery'],
  ['الشحن', 'M9 2v6M15 2v6M6 8h12v3a6 6 0 01-12 0zM12 17v5', 'charging'],
  ['وقع في المية', 'M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z', 'water'],
  ['الصوت', 'M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 010 6', 'sound'],
  ['مش بيفتح', 'M12 3v9M7 6a8 8 0 1010 0', 'power'],
];
const TABS = [['home','الرئيسية',LuHouse],['faults','الصيانة',LuCpu],['queue','دورك',LuTimer],['work','أعمالنا',LuBadgeCheck],['help','التواصل',LuPhone]] as const;
const PhoneLab = dynamic(() => import('@/components/PhoneLab'), { ssr: false, loading: () => <div className="pl-card pl-wait" aria-hidden="true"/> });
const T = ({children}:{children:React.ReactNode}) => <bdi>{children}</bdi>;
const Icon = ({d}:{d:string}) => <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} pathLength="1"/></svg>;
const dirOf = (v:string) => { const m = v.match(/[A-Za-z\u0590-\u08FF]/); return !m || /[\u0590-\u08FF]/.test(m[0]) ? 'rtl' : 'ltr'; };
const toNum = (v:string) => Number(v.replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g,''));

export default function Page() {
  const { rows, failed, at, busy, refresh } = useQueue(), [mine,setMine] = useState('');
  const [tab,setTab] = useState<'home'|'queue'|'faults'|'work'|'help'>('home');
  // cross-fade between tabs where the browser supports it; the tour switches instantly so it can measure
  const goTab = (k: typeof tab) => { const at = (x: string) => TABS.findIndex(t => t[0] === x); document.documentElement.dataset.dir = at(k) > at(tab) ? 'next' : 'prev';
    if (k === tab) return scrollTo({ top: 0, behavior: 'smooth' });
    const run = () => { setTab(k); scrollTo(0,0); }, d = document as any;
    if (!d.startViewTransition || document.documentElement.classList.contains('touring') || matchMedia('(prefers-reduced-motion: reduce)').matches) run(); else d.startViewTransition(() => flushSync(run)); };
  const before = useRef('');
  const [miss,setMiss] = useState('');
  const [sawFaults,setSawFaults] = useState(false);
  useEffect(() => { if (tab==='faults') setSawFaults(true); }, [tab]);
  const shop = useShop(), [part,setPart] = useState(''), [device,setDevice] = useState('');
  const ask = (text:string) => wa(shop.whatsapp, text);
  const [intro,setIntro] = useState(true), online = useOnline(), off = !online || (failed && !rows);
  useEffect(() => { const f = () => setIntro(false); if ((window as any).ixDone) f(); addEventListener('ixdone', f); return () => removeEventListener('ixdone', f); }, []);
  useEffect(() => { const q = new URLSearchParams(location.search).get('tab'); if (q==='queue'||q==='help'||q==='work'||q==='faults') setTab(q);
    try { setMine(localStorage.getItem('myRef') || ''); setDevice(localStorage.getItem('myDevice') || ''); } catch {} }, []);
  const me = rows?.find(r => r.ref === mine);
  useEffect(() => { const fit = () => setIntro(false); const t = setTimeout(fit, 50); return () => clearTimeout(t); }, [tab, intro, rows, me]);
  useReveal([tab, rows?.length, intro, !!me]);
  useEffect(() => { const now = me ? me.ref+me.status : ''; if (me && before.current.startsWith(me.ref) && before.current !== now) { toast('حالة جهازك اتغيرت: '+AR[me.status]); notify('جهازك: '+AR[me.status], me.device); } before.current = now; }, [me?.ref, me?.status]);
  useEffect(() => { if (rows && mine && !rows.some(r => r.ref === mine)) { setMine(''); try { localStorage.removeItem('myRef'); } catch {} } }, [rows, mine]);
  const save = (ref:string) => { setMine(ref); try { localStorage.setItem('myRef', ref); } catch {} };
  const saveDevice = (v:string) => { setDevice(v); try { localStorage.setItem('myDevice', v); } catch {} };
  const find = (e:React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const n = toNum(new FormData(e.currentTarget).get('n') as string); if (!n || !rows) return;
    const hit = rows.find(r => num(r) === n); if (hit) { setMiss(''); save(hit.ref); } else setMiss(String(n)); };
  const fault = me && SHOW_FAULT_WHEN.includes(me.status) ? diagOf(me.fault) : null;
  const stage = me ? STAGES.findIndex(s => s.includes(me.status)) : -1;

  // Fetch the 3D code while the visitor is still on another tab, so the repair tab opens without the wait.
  useEffect(() => { const t = setTimeout(() => { import('@/components/PhoneLab').catch(() => {}); }, 1200); return () => clearTimeout(t); }, []);

  const nav = (cls: string, aria: string) => <nav className={cls} aria-label={aria}>
    <i className="nav-ink" aria-hidden="true" style={{ ['--i' as any]: TABS.findIndex(t => t[0] === tab) }} />
    {TABS.map(([k,n,Ic]) => <button key={k} type="button" data-tabnav={k} aria-current={tab===k ? 'page' : undefined} onClick={() => goTab(k)}><Ic aria-hidden="true"/><span>{n}</span></button>)}
  </nav>;

  return <div className="cust">
    <aside className="cust-side" aria-label="أقسام صيانة بلس">
      <Link href="/" className="side-brand" aria-label="صيانة بلس — الرئيسية"><Logo/></Link>
      {nav('side-nav', 'التنقل الرئيسي')}
      <div className="side-foot">
        <Install/>
        <div className="side-help">
          <b>محتاج مساعدة؟</b>
          <small>ابعتلنا على واتساب وهنرد عليك في أقرب وقت.</small>
          <a href={ask(hello)} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>كلّمنا على واتساب</a>
        </div>
      </div>
    </aside>

    <div className="cust-body">
      <header className="cust-top">
        {tab==='home' ? <AppMark/> : <b className="cust-title">{TABS.find(t => t[0]===tab)![1]}</b>}
        <div className="cust-top-x"><Install/><a className="top-wa" href={ask(hello)} target="_blank" rel="noreferrer" aria-label="كلمنا على واتساب"><FaWhatsapp aria-hidden="true"/></a></div>
      </header>

      {failed && !off && <p role="alert" className="fail">مقدرناش نحدّث، هنجرب تاني لوحدنا.</p>}

      <main key={tab} id="main" tabIndex={-1} className="cust-main route-in">
        {tab==='home' && <Home count={rows ? rows.length : null} faults={FAULTS} go={goTab} ask={ask(hello)}>
          {off ? <Offline/> : <Tracker me={me} stage={stage} miss={miss} find={find} stop={() => save('')} clearMiss={() => setMiss('')} ask={ask} toQueue={() => goTab('queue')}/>}
          {fault && <div className="c-seefault" data-rv><SeeFault key={me.ref} slug={fault.slug} name={me.device} device={device || me.device} ask={ask}/></div>}
        </Home>}

        {(sawFaults || tab==='faults') && <div hidden={tab!=='faults'} className="faults-tab">
          <PageHero icon={LuCpu} title="الصيانة" sub="اعرف موبايلك فيه إيه من جوه."/>
          <div className="faults-grid">
            <div className="faults-col">
              <label className="card devcard c-dev" data-rv><span>نوع جهازك <small>(اختياري، بيتكتب في رسالة الواتساب)</small></span>
                <input value={device} onChange={e => saveDevice(e.target.value)} placeholder="مثال: آيفون 13 أو سامسونج A54" maxLength={40} autoComplete="off" dir={dirOf(device)} enterKeyHint="done"/></label>
              <div className="card c-mat" data-rv><PhoneLab ask={ask} device={device} fault={fault} fallback={<Mat onPick={setPart} active={part} title="اختار الجزء البايظ">
                {part && <a className="pick" href={ask(partMsg(part, device))} target="_blank" rel="noreferrer">اسأل عن {part}</a>}</Mat>}/></div>
            </div>
            <div className="faults-col">
              <div className="card c-tiles" data-rv><h2>نوع العطل</h2><p className="sub">دوس على العطل وشوف إيه اللي بيحصل جوّه جهازك.</p><div className="tiles">
                {FAULTS.map(([n,d,slug]) => <Link key={n} href={'/fault/'+slug}><span><Icon d={d}/></span>{n}<LuChevronLeft aria-hidden="true"/></Link>)}</div></div>
              <div className="c-anat" data-rv><Anatomy ask={ask} device={device}/></div>
            </div>
          </div>
        </div>}

        {tab==='queue' && (off ? <Offline full/> : !rows ? (!failed && <Loader/>) : <Queue rows={rows} mine={mine} save={save} at={at} busy={busy} refresh={refresh} find={find} miss={miss} clearMiss={() => setMiss('')} ask={ask}/>)}

        {tab==='work' && <Gallery active/>}

        {tab==='help' && (() => { const Q = quick(me ? me.device : device, me ? num(me) : null);
          return <div className="help-page">
            <PageHero icon={LuPhone} title="التواصل" sub="احنا قريبين منك، وأي سؤال واتساب واحد يفصله."/>
            <div className="help-grid">
              <div className="help-main">
                <Place shop={shop}/>
                <a className="wa-cta" data-rv href={ask(hello)} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/><span><b>ابدأ محادثة على واتساب</b><small dir="ltr">{shop.whatsapp}</small></span><LuArrowLeft aria-hidden="true"/></a>
                <div className="card quick" data-rv><h2>رسايل جاهزة</h2><p className="sub">اختار الرسالة اللي تناسبك وابعتلنا على طول.</p>
                  {Q.map(q => <a key={q.label} href={ask(q.text)} target="_blank" rel="noreferrer"><span>{q.label}</span><LuChevronLeft aria-hidden="true"/></a>)}
                  <Link href="/estimate"><span>اعرف سعر تقريبي قبل ما تيجي</span><LuChevronLeft aria-hidden="true"/></Link></div>
              </div>
              <div className="help-side">
                <div className="branch" data-rv><Link href="/admin" prefetch={false} className="hid" tabIndex={-1} aria-hidden="true"><LuStore/></Link><p>لو عايز تفاصيل أكتر عن جهازك، عدّي علينا في الفرع.</p></div>
                <Social/>
              </div>
            </div>
          </div>; })()}
      </main>

      {nav('cust-bottom', 'التنقل الرئيسي')}
    </div>
    <Tour/>
  </div>;
}
