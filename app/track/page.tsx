'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuCircleCheck, LuCircleX, LuChevronLeft } from 'react-icons/lu';
import { Loader, SubTop, Steps } from '@/components/ui';
import { db, run, money, when, AR, num, wa } from '@/lib/db';
import { useShop } from '@/lib/shop';
import SeeFault from '@/components/SeeFault';
import Journey from '@/components/Journey';
import WarrantyCard from '@/components/Warranty';
import PassportCard from '@/components/PassportCard';
import RewardCard from '@/components/RewardCard';
import { diagOf, SHOW_FAULT_WHEN } from '@/lib/diagnosis';

const SAY: Record<string,string> = {received:'استلمنا جهازك',diagnosing:'بنفحص جهازك',awaiting_approval:'تم تسجيل ردك',queued:'جهازك في الدور',awaiting_parts:'مستنيين قطعة الغيار',in_progress:'جهازك بيتصلح',testing:'بنجرّب جهازك',ready:'جهازك جاهز، تعالى استلمه',delivered:'اتسلّم',cancelled:'الطلب ملغي'};

export default function Track() {
  const [t,set] = useState<any>(undefined), [row,setRow] = useState<any>(null);
  const [sure,setSure] = useState(false), [sending,setSending] = useState(false);
  // Extras from the newer features. Each is optional: if one fails (or its migration is not run) the rest of the page works as before.
  const [ex,setEx] = useState<any>({});
  const shop = useShop();
  const args = () => new URLSearchParams(location.search);
  const safe = (p: PromiseLike<any>) => Promise.resolve(p).then((r: any) => r.error ? null : r.data, () => null);
  const extras = async (first: boolean) => { const a = { p_ref: args().get('ref'), p_token: args().get('token') };
    const [updates, warranty, passport, reward] = await Promise.all([safe(db.rpc('track_updates', a)), first ? safe(db.rpc('track_warranty', a)) : null, first ? safe(db.rpc('track_passport', a)) : null, first ? safe(db.rpc('track_reward', a)) : null]);
    setEx((o: any) => ({ updates: updates ?? o.updates, warranty: warranty ?? o.warranty, passport: passport ?? o.passport, reward: reward ?? o.reward })); };
  const load = async (first = false) => {
    const { data } = await db.rpc('track_repair',{p_ref:args().get('ref'),p_token:args().get('token')}); set(data); if (data) extras(first);
    // Remember this device so the queue opens on it, and find its place in the line.
    if (data?.ref) { try { localStorage.setItem('myRef', data.ref); } catch {} const q = await db.rpc('public_queue'); setRow(q.data?.find((r:any) => r.ref===data.ref) ?? null); }
  };
  useEffect(() => { load(true); const id = setInterval(() => { if (!document.hidden) load(); }, 20000); const back = () => { if (!document.hidden) load(); }; document.addEventListener('visibilitychange',back); return () => { clearInterval(id); document.removeEventListener('visibilitychange',back); }; }, []);
  if (t===undefined) return <Loader/>;
  if (!t) return <section className="tk2"><SubTop/><div className="tk2-card tk2-lost"><h1>مش قادرين نفتح صفحة جهازك</h1>
    <p>اتأكد إن اللينك اتفتح كامل زي ما وصلك، أو إن النت شغال، وجرّب تاني.</p>
    <button type="button" onClick={() => { set(undefined); load(true); }}>جرّب تاني</button>
    <a className="tk2-wa" href={wa(shop.whatsapp, 'مش عارف أفتح صفحة متابعة جهازي، ممكن تساعدوني؟')} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>كلّمنا على واتساب</a>
    <Link className="tk2-quiet" href="/">الرئيسية</Link></div></section>;
  const q = t.quotation, ask = t.status==='awaiting_approval' && q?.status==='pending';
  const decide = async (a:boolean) => { setSending(true); if (await run(db.rpc('decide_quote',{p_quote:q.id,p_approve:a,p_token:args().get('token')}))) await load(); setSending(false); setSure(false); };

  return <section className="tk2">
    <SubTop/>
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
            <button data-nosync className="tk2-no" disabled={sending} onClick={() => decide(false)}>أيوه، مش موافق</button>
            <button className="tk2-quiet" disabled={sending} onClick={() => setSure(false)}>رجوع</button></>
        : <><button data-nosync className="tk2-yes" disabled={sending} onClick={() => decide(true)}>{sending ? 'بنسجّل ردك…' : 'موافق على السعر'}</button>
            <button className="tk2-quiet" disabled={sending} onClick={() => setSure(true)}>مش موافق</button></>)}
      {q.status==='approved' && <p className="tk2-res"><LuCircleCheck aria-hidden="true"/>وصلتنا موافقتك</p>}
      {q.status==='rejected' && <p className="tk2-res no"><LuCircleX aria-hidden="true"/>وصلنا إنك مش موافق</p>}
    </div>}
    {row?.turn!=null && <Link href="/?tab=queue" className="tk2-card tk2-row"><span>دورك<b>{row.turn===1 ? 'جهازك هو الجاي' : `قدامك ${row.turn-1}`}</b></span><LuChevronLeft aria-hidden="true"/></Link>}
    <WarrantyCard w={ex.warranty} refNo={t.ref} token={args().get('token')!} device={t.device} no={num(t)} shop={shop} onChange={() => extras(true)}/>
    <Journey timeline={t.timeline} updates={ex.updates?.updates}/>
    <PassportCard p={ex.passport} refNo={t.ref} token={args().get('token')!} device={t.device} onChange={p => setEx((o: any) => ({ ...o, passport: p }))}/>
    <RewardCard r={ex.reward} shop={shop}/>
    <a className="tk2-wa" href={wa(shop.whatsapp, `ممكن أسأل عن جهازي ${t.device}؟ رقم الإيصال ${num(t)}.`)} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>اسأل على واتساب</a>
  </section>;
}
