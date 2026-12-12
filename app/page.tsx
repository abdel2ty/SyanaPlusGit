'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LuListOrdered, LuWrench, LuImages, LuPhone, LuSearch } from 'react-icons/lu';
import { AR, money, num } from '@/lib/db';
import { unlock } from '@/lib/voice';
import Intro from '@/components/Intro';
import Client from '@/components/Client';
import LabCard from '@/components/LabCard';
const STAGES = [['received','diagnosing'],['awaiting_approval','queued','awaiting_parts'],['in_progress'],['testing'],['ready']];
const toNum = (v:string) => Number(v.replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g,''));
let entered = false;
export default function Home() {
  const router = useRouter(), [miss,setMiss] = useState(''), [intro,setIntro] = useState(!entered), [leaving,setLeaving] = useState(false);
  const enter = (sound = false) => { if (leaving) return; if (sound) unlock(); setLeaving(true); entered = true; setTimeout(() => setIntro(false), 1100); };
  useEffect(() => { const t = new URLSearchParams(location.search).get('tab'); if (t) router.replace(t==='help' ? '/contact' : t==='work' ? '/works' : '/queue'); }, []);
  return <Client hold={intro && !leaving}>{({rows,mine,save,me,device,ask}) => {
    const stage = me ? STAGES.findIndex(x => x.includes(me.status)) : -1;
    const find = (e:React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const n = toNum(new FormData(e.currentTarget).get('n') as string); if (!n || !rows) return;
      const hit = rows.find(r => num(r) === n); if (hit) { setMiss(''); save(hit.ref); } else setMiss(String(n)); };
    return <>{intro && <Intro leaving={leaving} onEnter={enter}/>}<div className="hm">
      <section className="trk" aria-live="polite">{me ? <>
        <small><bdi>{me.device}</bdi></small><h1>{AR[me.status]}</h1>
        <div className="bar">{STAGES.map((_,i) => <i key={i} className={i<=stage?'on':''}/>)}</div>
        <div className="trk-meta"><span>دورك <b>{me.turn ?? 'جاهز'}</b></span><span>التكلفة <b>{me.price==null ? 'بعد الفحص' : money(me.price)}</b></span></div>
        <button type="button" className="trk-other" onClick={() => save('')}>جهاز تاني</button>
      </> : <>
        <h1>جهازك وصل لفين؟</h1>
        <form onSubmit={find}><input name="n" inputMode="numeric" autoComplete="off" placeholder="رقم الإيصال" aria-label="رقم الإيصال" required onChange={() => setMiss('')}/><button aria-label="ابحث"><LuSearch aria-hidden="true"/></button></form>
        {miss && <p>مفيش جهاز بالرقم <bdi>{miss}</bdi> في الطابور.</p>}
      </>}</section>
      <LabCard ask={ask} device={device}/>
      <div className="grid4">
        <Link href="/queue"><LuListOrdered aria-hidden="true"/><b>الطابور</b><small>{rows ? rows.length + ' أجهزة' : '…'}</small></Link>
        <Link href="/services"><LuWrench aria-hidden="true"/><b>الأعطال</b><small>إيه اللي بايظ؟</small></Link>
        <Link href="/works"><LuImages aria-hidden="true"/><b>قبل وبعد</b><small>من شغلنا</small></Link>
        <Link href="/contact"><LuPhone aria-hidden="true"/><b>كلّمنا</b><small>واتساب</small></Link>
      </div>
    </div></>; }}</Client>;
}
