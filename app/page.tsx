'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuStore, LuCircleCheck, LuTicket, LuHouse, LuTimer, LuPhone, LuChevronLeft, LuChevronsUp, LuBadgeCheck, LuSmartphone, LuWrench, LuCpu, LuHand, LuX } from 'react-icons/lu';
import { db, AR, money, wa, iso, num } from '@/lib/db';
import { toast, notify } from '@/lib/fx';
import { useQueue } from '@/lib/useQueue';
import { Loader, PageHero } from '@/components/ui';
import { useReveal } from '@/components/useReveal';
import { useShop } from '@/lib/shop';
import { GROUPS, groupOf } from '@/lib/stages';
import dynamic from 'next/dynamic';
import Mat from '@/components/Mat';
import Logo from '@/components/Logo';
import { partMsg, quick, hello } from '@/lib/msgs';
import Anatomy, { Tip } from '@/components/Anatomy';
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
const TABS = [['home','الرئيسية',LuHouse],['queue','دورك',LuTimer],['faults','الصيانة',LuCpu],['work','أعمالنا',LuBadgeCheck],['help','التواصل',LuPhone]] as const;
const PhoneLab = dynamic(() => import('@/components/PhoneLab'), { ssr: false, loading: () => <div className="pl-card pl-wait" aria-hidden="true"/> });
const T = ({children}:{children:React.ReactNode}) => <bdi>{children}</bdi>;
const Icon = ({d}:{d:string}) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} pathLength="1"/></svg>;
const dirOf = (v:string) => { const m = v.match(/[A-Za-z\u0590-\u08FF]/); return !m || /[\u0590-\u08FF]/.test(m[0]) ? 'rtl' : 'ltr'; };
const toNum = (v:string) => Number(v.replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g,''));


export default function Home() {
  const { rows, failed, at, busy, refresh } = useQueue(), [mine,setMine] = useState('');
  const [tab,setTab] = useState<'home'|'queue'|'faults'|'work'|'help'>('home'), [install,setInstall] = useState<any>(null);
  const before = useRef('');
  const tabsRef = useRef<HTMLDivElement>(null), [ind,setInd] = useState({x:0,w:0}), [scrolled,setScrolled] = useState(false);
  const [miss,setMiss] = useState('');
  const shop = useShop(), [part,setPart] = useState(''), [device,setDevice] = useState('');
  const ask = (text:string) => wa(shop.whatsapp, text);
  const [intro,setIntro] = useState(true), online = useOnline(), off = !online || (failed && !rows);
  useEffect(() => { const f = () => setIntro(false); if ((window as any).ixDone) f(); addEventListener('ixdone', f); return () => removeEventListener('ixdone', f); }, []);
  useEffect(() => { const q = new URLSearchParams(location.search).get('tab'); if (q==='queue'||q==='help'||q==='work'||q==='faults') setTab(q);
    try { setMine(localStorage.getItem('myRef') || ''); setDevice(localStorage.getItem('myDevice') || ''); } catch {}
    const offer = (e:any) => { e.preventDefault(); setInstall(e); };
    addEventListener('beforeinstallprompt', offer);
    return () => removeEventListener('beforeinstallprompt', offer); }, []);
  const me = rows?.find(r => r.ref === mine);
  useEffect(() => { const fit = () => { const b = tabsRef.current?.querySelector<HTMLElement>('[aria-current=true]'); if (b) setInd({x:b.offsetLeft,w:b.offsetWidth}); };
    fit(); addEventListener('resize',fit); (document as any).fonts?.ready.then(fit); return () => removeEventListener('resize',fit); }, [tab, intro]);
  useEffect(() => { const on = () => setScrolled(scrollY > 6); on(); addEventListener('scroll',on,{passive:true}); return () => removeEventListener('scroll',on); }, []);
  useReveal([tab, rows?.length, intro, !!me]);
  useEffect(() => { const now = me ? me.ref+me.status : ''; if (me && before.current.startsWith(me.ref) && before.current !== now) { toast('حالة جهازك اتغيرت: '+AR[me.status]); notify('جهازك: '+AR[me.status], me.device); } before.current = now; }, [me?.ref, me?.status]);
  useEffect(() => { if (rows && mine && !rows.some(r => r.ref === mine)) { setMine(''); try { localStorage.removeItem('myRef'); } catch {} } }, [rows, mine]);
  const save = (ref:string) => { setMine(ref); try { localStorage.setItem('myRef', ref); } catch {} };
  const saveDevice = (v:string) => { setDevice(v); try { localStorage.setItem('myDevice', v); } catch {} };
  const find = (e:React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const n = toNum(new FormData(e.currentTarget).get('n') as string); if (!n || !rows) return;
    const hit = rows.find(r => num(r) === n); if (hit) { setMiss(''); save(hit.ref); } else setMiss(String(n)); };
  const fault = me && SHOW_FAULT_WHEN.includes(me.status) ? diagOf(me.fault) : null;
  const stage = me ? STAGES.findIndex(s => s.includes(me.status)) : -1;

  const waiting = me?.status === 'awaiting_approval', ready = me?.status === 'ready';
  const StatusIc = waiting ? LuHand : ready ? LuCircleCheck : LuWrench;
  const track = <div className={'card ' + (me ? 'dvc' : 'hero')} aria-live="polite" data-rv>
    {me ? <>
      <header className="dvc-head"><span className="dvc-ic"><LuSmartphone aria-hidden="true"/></span><div><b><T>{me.device}</T></b><small>إيصال {num(me)}</small></div></header>
      <div className={'dvc-now' + (waiting ? ' wait' : ready ? ' ok' : '')}><StatusIc aria-hidden="true"/><div><small>حالة الجهاز دلوقتي</small><h1>{AR[me.status]}</h1></div></div>
      <ol className="dvc-steps">{['استلام', waiting ? 'الموافقة' : 'الدور', 'تصليح', 'تجربة', 'جاهز'].map((n,i) => <li key={i} className={i<stage || ready ? 'done' : i===stage ? 'on' : ''} aria-current={i===stage ? 'step' : undefined}><i/>{n}</li>)}</ol>
      <dl className="dvc-facts"><div><dt>دورك</dt><dd>{me.turn ?? 'جاهز'}</dd></div><div><dt>{waiting ? 'السعر المطلوب' : 'التكلفة'}</dt><dd>{me.price==null ? 'بعد الفحص' : <T>{money(me.price)}</T>}</dd></div></dl>
      {waiting && <a className="dvc-reply" href={ask(`بخصوص جهازي ${iso(me.device)} إيصال ${num(me)}: عايز أرد على السعر.`)} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>رد على السعر على واتساب</a>}
      <button type="button" className="dvc-off" onClick={() => save('')}><LuX aria-hidden="true"/><span><b>إلغاء متابعة الجهاز ده</b><small>وتقدر تكتب رقم إيصال تاني</small></span></button>
    </> : <>
      <h1>متابعة الجهاز</h1>
      <form onSubmit={find}>
        <input name="n" inputMode="numeric" autoComplete="off" enterKeyHint="search" placeholder="رقم الإيصال" aria-label="رقم الإيصال" required onChange={() => setMiss('')}/><button>شوف</button></form>
      <p className="tk-hint">اكتب رقم إيصالك وهنعرض جهازك هنا. بعد ما نفحصه هتلاقي العطل متعلّم باللون الأحمر على الموبايل ثري دي، ودوس عليه تشوف الشرح.</p>
      {miss && <p className="miss">مفيش جهاز بالرقم <bdi dir="ltr">{miss}</bdi> في قايمة الدور حاليًا. اتأكد من رقم الإيصال أو راجعنا في الفرع.</p>}
    </>}
  </div>;

  // Fetch the 3D code while the visitor is still on another tab, so the repair tab opens without the wait.
  useEffect(() => { const t = setTimeout(() => { import('@/components/PhoneLab').catch(() => {}); }, 1200); return () => clearTimeout(t); }, []);

  return <div className="site">
    <header className={'topbar' + (scrolled ? ' scrolled' : '')}><Logo/><span className="grow"/>
      <Install/>
      <div className="tabs" ref={tabsRef}><i className="tab-ind" aria-hidden="true" style={{ width: ind.w, transform: `translateX(${ind.x}px)` }}/>{TABS.map(([k,n,Ic]) => <button key={k} aria-current={tab===k} onClick={() => { setTab(k); scrollTo(0,0); }}><Ic aria-hidden="true"/>{n}</button>)}</div></header>

    {failed && !off && <p role="alert" className="fail">مقدرناش نحدّث، هنجرب تاني لوحدنا.</p>}

    {tab==='home' && <div className="page one home">
      {off ? <Offline/> : track}
      {fault && <div className="c-seefault" data-rv><SeeFault key={me.ref} slug={fault.slug} name={me.device} device={device || me.device} ask={ask}/></div>}
      <div className="card shortcuts" role="navigation" aria-label="أقسام الموقع" data-rv>{([
        ['queue', LuTimer, 'دورك', rows ? `${rows.length} في القايمة` : 'تابع الأجهزة'],
        ['faults', LuCpu, 'الصيانة', 'اعرف موبايلك فيه إيه'],
        ['work', LuBadgeCheck, 'أعمالنا', 'قبل الصيانة وبعدها'],
      ] as const).map(([k, Ic, n, sub]) => <button key={k} type="button" onClick={() => { setTab(k); scrollTo(0,0); }}>
        <Ic aria-hidden="true"/><span><b>{n}</b><small>{sub}</small></span><LuChevronLeft aria-hidden="true"/></button>)}</div>
      <Tip/>
    </div>}

    {tab==='faults' && <div className="page">
      <PageHero icon={LuCpu} title="الصيانة" sub="اعرف موبايلك فيه إيه من جوه."/>
      <div className="colA">
        <label className="card devcard c-dev" data-rv><span>نوع جهازك <small>(اختياري، بيتكتب في رسالة الواتساب)</small></span>
          <input value={device} onChange={e => saveDevice(e.target.value)} placeholder="مثال: آيفون 13 أو سامسونج A54" maxLength={40} autoComplete="off" dir={dirOf(device)} enterKeyHint="done"/></label>
        <div className="o1 c-mat" data-rv><PhoneLab ask={ask} device={device} fault={fault} fallback={<Mat onPick={setPart} active={part} title="اختار الجزء البايظ">
          {part && <a className="pick" href={ask(partMsg(part, device))} target="_blank" rel="noreferrer">اسأل عن {part}</a>}</Mat>}/></div>
      </div>
      <div className="colB">
        <div className="card o3 c-tiles" data-rv><h2>نوع العطل</h2><p className="sub">دوس على العطل وشوف إيه اللي بيحصل جوّه جهازك.</p><div className="tiles">
          {FAULTS.map(([n,d,slug]) => <Link key={n} href={'/fault/'+slug}><span><Icon d={d}/></span>{n}</Link>)}</div></div>
        <div className="o3 c-anat"><Anatomy ask={ask} device={device}/></div>
      </div>
    </div>}

    {tab==='queue' && (off ? <Offline full/> : !rows ? (!failed && <Loader/>) : <Queue rows={rows} mine={mine} save={save} at={at} busy={busy} refresh={refresh} find={find} miss={miss} clearMiss={() => setMiss('')} ask={ask}/>)}

    {tab==='work' && <Gallery active/>}

    {tab==='help' && (() => { const Q = quick(me ? me.device : device, me ? num(me) : null);
      return <div className="cpage">
        <PageHero icon={LuPhone} title={'كلّم ' + shop.contact_name} sub="ابعتلنا على واتساب وهنرد عليك."/>
        <a className="wa-cta" data-rv href={ask(hello)} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/><span><b>ابدأ محادثة على واتساب</b><small dir="ltr">{shop.whatsapp}</small></span></a>
        <div className="card quick" data-rv><h2>رسايل جاهزة</h2>{Q.map(q => <a key={q.label} href={ask(q.text)} target="_blank" rel="noreferrer">{q.label}<LuChevronLeft aria-hidden="true"/></a>)}<Link href="/estimate">اعرف سعر تقريبي قبل ما تيجي<LuChevronLeft aria-hidden="true"/></Link></div>
        <div className="branch" data-rv><Link href="/admin" prefetch={false} className="hid" tabIndex={-1} aria-hidden="true"><LuStore/></Link><p>لو عايز تفاصيل أكتر عن جهازك، عدّي علينا في الفرع.</p></div></div>; })()}
  </div>;
}
