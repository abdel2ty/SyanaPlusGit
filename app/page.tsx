'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { LuCircleCheck, LuListOrdered, LuWrench, LuImages, LuPhone } from 'react-icons/lu';
import { AR, money, num } from '@/lib/db';
import { partMsg } from '@/lib/msgs';
import { unlock } from '@/lib/voice';
import { Loader } from '@/components/ui';
import Mat from '@/components/Mat';
import Intro from '@/components/Intro';
import { Tip } from '@/components/Anatomy';
import Client from '@/components/Client';

const STAGES = [['received','diagnosing'],['awaiting_approval','queued','awaiting_parts'],['in_progress'],['testing'],['ready']];
const PhoneLab = dynamic(() => import('@/components/PhoneLab'), { ssr: false, loading: () => <div className="pl-card pl-wait" aria-hidden="true"/> });
const T = ({children}:{children:React.ReactNode}) => <bdi>{children}</bdi>;
const dirOf = (v:string) => { const m = v.match(/[A-Za-z\u0590-\u08FF]/); return !m || /[\u0590-\u08FF]/.test(m[0]) ? 'rtl' : 'ltr'; };
const toNum = (v:string) => Number(v.replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g,''));
const SHORT = [['/queue','الطابور',LuListOrdered],['/services','الأعطال',LuWrench],['/works','قبل وبعد',LuImages],['/contact','واتساب',LuPhone]] as const;
let entered = false;
export default function Home() {
  const router = useRouter(), [install,setInstall] = useState<any>(null), [miss,setMiss] = useState(''), [part,setPart] = useState('');
  const [intro,setIntro] = useState(!entered), [leaving,setLeaving] = useState(false);
  const enter = (sound = false) => { if (leaving) return; if (sound) unlock(); setLeaving(true); entered = true; setTimeout(() => setIntro(false), 1100); };
  useEffect(() => { const t = new URLSearchParams(location.search).get('tab'); if (t) router.replace(t==='help' ? '/contact' : t==='work' ? '/works' : '/queue');
    const offer = (e:any) => { e.preventDefault(); setInstall(e); }; addEventListener('beforeinstallprompt', offer);
    return () => removeEventListener('beforeinstallprompt', offer); }, []);
  return <Client hold={intro && !leaving}>{({rows,failed,mine,save,me,device,saveDevice,ask}) => {
  const stage = me ? STAGES.findIndex(x => x.includes(me.status)) : -1;
  const find = (e:React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const n = toNum(new FormData(e.currentTarget).get('n') as string); if (!n || !rows) return;
    const hit = rows.find(r => num(r) === n); if (hit) { setMiss(''); save(hit.ref); } else setMiss(String(n)); };
  const track = <div className="card hero" aria-live="polite" data-rv>
    {me ? <>
      <small><T>{me.device}</T></small><h1>{AR[me.status]}</h1>
      <div className="bar">{STAGES.map((_,i) => <i key={i} className={i<=stage?'on':''} style={{ ['--k' as any]: i }}/>)}</div>
      <dl><div><dt>دورك</dt><dd>{me.turn ?? 'جاهز للاستلام'}</dd></div><div><dt>التكلفة</dt><dd>{me.price==null ? 'بعد الفحص' : <T>{money(me.price)}</T>}</dd></div></dl>
      <button className="link" onClick={() => save('')}>جهاز تاني</button>
    </> : <>
      <h1>متابعة الجهاز</h1>
      <form onSubmit={find}>
        <input name="n" inputMode="numeric" autoComplete="off" enterKeyHint="search" placeholder="رقم الإيصال" aria-label="رقم الإيصال" required onChange={() => setMiss('')}/><button>شوف</button></form>
      {miss && <p className="miss">مفيش جهاز بالرقم <bdi dir="ltr">{miss}</bdi> في الطابور حاليًا. اتأكد من رقم الإيصال أو راجعنا في الفرع.</p>}
    </>}
  </div>;

  return <>{intro && <Intro leaving={leaving} onEnter={enter}/>}<div className="home">
    <div className="stage"><PhoneLab ask={ask} device={device} fallback={<Mat onPick={setPart} active={part} title="اختار الجزء البايظ">{part && <a className="pick" data-snd href={ask(partMsg(part, device))} target="_blank" rel="noreferrer">اسأل عن {part}</a>}</Mat>}/></div>
    <div className="dock"><i className="grip" aria-hidden="true"/>
    {track}
    <div className="short">{SHORT.map(([h,t,Ic]) => <Link key={h} href={h}><span><Ic aria-hidden="true"/></span>{t}</Link>)}</div>
    {rows && <Link href="/queue" className="live"><i/>في الطابور دلوقتي<b>{rows.length}</b></Link>}
    <label className="dev"><span>نوع جهازك (اختياري)</span><input value={device} onChange={e => saveDevice(e.target.value)} placeholder="مثال: آيفون 13" maxLength={40} dir={dirOf(device)}/></label>
    <Tip/>
    {install && <button className="install" data-snd onClick={() => { install.prompt(); setInstall(null); }}>تثبيت التطبيق</button>}
    {!rows && !failed && <Loader/>}
    </div>
  </div></>; }}</Client>;
}
