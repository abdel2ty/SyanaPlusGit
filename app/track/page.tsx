'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuCircleCheck, LuCircleX, LuChevronLeft } from 'react-icons/lu';
import { Loader, Logo, Steps } from '@/components/ui';
import { db, run, money, when, AR, num, wa } from '@/lib/db';
import { useShop } from '@/lib/shop';
import SeeFault from '@/components/SeeFault';
import { diagOf, SHOW_FAULT_WHEN } from '@/lib/diagnosis';

const SAY: Record<string,string> = {received:'استلمنا جهازك',diagnosing:'بنفحص جهازك',awaiting_approval:'تم تسجيل ردك',queued:'جهازك في الدور',awaiting_parts:'مستنيين قطعة الغيار',in_progress:'جهازك بيتصلح',testing:'بنجرّب جهازك',ready:'جهازك جاهز، تعالى استلمه',delivered:'اتسلّم',cancelled:'الطلب ملغي'};

export default function Track() {
  const [t,set] = useState<any>(undefined), [row,setRow] = useState<any>(null);
  const [sure,setSure] = useState(false), [sending,setSending] = useState(false);
  const shop = useShop();
  const args = () => new URLSearchParams(location.search);
  const load = async () => {
    const { data } = await db.rpc('track_repair',{p_ref:args().get('ref'),p_token:args().get('token')}); set(data);
    // Remember this device so the queue opens on it, and find its place in the line.
    if (data?.ref) { try { localStorage.setItem('myRef', data.ref); } catch {} const q = await db.rpc('public_queue'); setRow(q.data?.find((r:any) => r.ref===data.ref) ?? null); }
  };
  useEffect(() => { load(); const id = setInterval(() => { if (!document.hidden) load(); }, 20000); const back = () => { if (!document.hidden) load(); }; document.addEventListener('visibilitychange',back); return () => { clearInterval(id); document.removeEventListener('visibilitychange',back); }; }, []);
  if (t===undefined) return <Loader/>;
  if (!t) return <section className="tk2"><Logo/><div className="tk2-card tk2-lost"><h1>مش قادرين نفتح صفحة جهازك</h1>
    <p>اتأكد إن اللينك اتفتح كامل زي ما وصلك، أو إن النت شغال، وجرّب تاني.</p>
    <button type="button" onClick={() => { set(undefined); load(); }}>جرّب تاني</button>
    <a className="tk2-wa" href={wa(shop.whatsapp, 'مش عارف أفتح صفحة متابعة جهازي، ممكن تساعدوني؟')} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>كلّمنا على واتساب</a>
    <Link className="tk2-quiet" href="/">الرئيسية</Link></div></section>;
  const q = t.quotation, ask = t.status==='awaiting_approval' && q?.status==='pending';
  const decide = async (a:boolean) => { setSending(true); if (await run(db.rpc('decide_quote',{p_quote:q.id,p_approve:a,p_token:args().get('token')}))) await load(); setSending(false); setSure(false); };

  return <section className="tk2">
    <Logo/>
    <div className="tk2-card tk2-head">
      <p className="tk2-dev"><bdi>{t.device}</bdi><span>إيصال {num(t)}</span></p>
      <h1>{ask ? 'مستنيين ردك على السعر' : SAY[t.status]}</h1>
      <Steps status={t.status}/>
    </div>
    {SHOW_FAULT_WHEN.includes(t.status) && diagOf(t.fault) && <SeeFault slug={t.fault} name={t.device} device={t.device} ask={text => wa(shop.whatsapp, text)}/>}
    {q && <div className="tk2-card tk2-price" aria-live="polite">
      <span>سعر الصيانة</span><b>{money(q.amount)}</b>
      {ask && (sure
        ? <><p>متأكد إنك مش موافق على السعر؟</p>
            <button className="tk2-no" disabled={sending} onClick={() => decide(false)}>أيوه، مش موافق</button>
            <button className="tk2-quiet" disabled={sending} onClick={() => setSure(false)}>رجوع</button></>
        : <><button className="tk2-yes" disabled={sending} onClick={() => decide(true)}>{sending ? 'بنسجّل ردك…' : 'موافق على السعر'}</button>
            <button className="tk2-quiet" disabled={sending} onClick={() => setSure(true)}>مش موافق</button></>)}
      {q.status==='approved' && <p className="tk2-res"><LuCircleCheck aria-hidden="true"/>وصلتنا موافقتك</p>}
      {q.status==='rejected' && <p className="tk2-res no"><LuCircleX aria-hidden="true"/>وصلنا إنك مش موافق</p>}
    </div>}
    {row?.turn!=null && <Link href="/?tab=queue" className="tk2-card tk2-row"><span>دورك<b>{row.turn===1 ? 'جهازك هو الجاي' : `قدامك ${row.turn-1}`}</b></span><LuChevronLeft aria-hidden="true"/></Link>}
    <details className="tk2-card"><summary>مشوار جهازك</summary><ol>{t.timeline?.map((h:any,i:number) => <li key={i}><span>{AR[h.status]}</span><small><bdi>{when(h.at)}</bdi></small></li>)}</ol></details>
    <a className="tk2-wa" href={wa(shop.whatsapp, `ممكن أسأل عن جهازي ${t.device}؟ رقم الإيصال ${num(t)}.`)} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>اسأل على واتساب</a>
  </section>;
}
