'use client';
import { quoteMsg, statusMsg } from '@/lib/msgs';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Loader, Steps } from '@/components/ui';
import { db, run, values, useData, useSoft, money, when, AR, wa, iso, num } from '@/lib/db';
import { groupOf, NEXT } from '@/lib/stages';
import BeforeAfterEditor from '@/components/BeforeAfterEditor';
import FaultPicker from '@/components/FaultPicker';
import Finance, { Breakdown, QuoteForm } from '@/components/Finance';
import { costLines } from '@/lib/money';
import { toast } from '@/lib/fx';
import { WarrantyBadge } from '@/components/Warranty';
import WarrantyPanel, { ClaimsBanner } from '@/components/WarrantyPanel';
import DevicePanel from '@/components/DevicePanel';
import RewardPanel from '@/components/RewardPanel';
import UpdateComposer from '@/components/UpdateComposer';
import { useShop } from '@/lib/shop';

const CANCELABLE = ['received','diagnosing','awaiting_approval','queued','awaiting_parts'];
export default function Ticket() {
  const id = useParams().id as string;
  const payKey = useRef<string|null>(null), partKey = useRef<string|null>(null);
  const [t,reload] = useData(() => db.from('repair_tickets').select('*,customers(*),quotations(*),invoices(*),payments(*),status_history(*)').eq('id',id).single(),[id]);
  const [next] = useData(() => db.from('status_transitions').select('*'));
  const [parts] = useData(() => db.from('parts').select('*').order('name'));
  const [moves,reloadMoves] = useData(() => db.from('stock_movements').select('*,parts(name)').eq('ticket_id',id).order('created_at'),[id]);
  const [costs,reloadCosts] = useData(() => db.from('ticket_costs').select('*').eq('ticket_id',id).order('created_at'),[id]);
  const [claims,reloadClaims] = useSoft(() => db.from('warranty_claims').select('*').eq('ticket_id',id).order('created_at',{ascending:false}),[id]);
  const shop = useShop();
  const [busy,setBusy] = useState(false), [sure,setSure] = useState(false);
  // The second tap to cancel lapses on its own, so a stray tap later cannot cancel a device.
  useEffect(() => { if (!sure) return; const id = setTimeout(() => setSure(false), 4000); return () => clearTimeout(id); }, [sure]);
  if (!t || !moves || !costs) return <Loader/>;
  const s: string = t.status, g = groupOf(s);
  const q = [...t.quotations].sort((a:any,b:any)=>b.version-a.version)[0];
  const inv = Array.isArray(t.invoices) ? t.invoices[0] : t.invoices;
  const paid = t.payments.reduce((n:number,p:any)=>n+Math.round(p.amount*100),0)/100;
  const due = inv ? Number(inv.revenue) : q?.status==='approved' ? Number(q.amount) : null;
  const left = due==null ? null : Math.round((due-paid)*100)/100;
  const link = `${location.origin}/track?ref=${t.ref}&token=${t.tracking_token}`;
  const act = async (x:PromiseLike<any>) => { setBusy(true); const ok = await run(x); setBusy(false); if (ok) { reload(); reloadMoves(); reloadCosts(); reloadClaims(); } return ok; };
  const go = (...to:string[]) => async () => { for (const x of to) if (!(await act(db.rpc('change_status',{p_ticket:id,p_to:x})))) return; };
  const pay = async (amount:number) => { payKey.current ||= crypto.randomUUID(); if (await act(db.rpc('record_payment',{p_ticket:id,p_amount:amount,p_method:'cash',p_key:payKey.current}))) payKey.current = null; };
  const pct = inv ? Number(inv.technician_pct) : Number(t.technician_pct), costSum = costLines(moves,costs).sum;
  const doQuote = (then?:string) => async (v:any) => {
    if (!(await act(db.from('quotations').insert({ticket_id:id,version:(q?.version||0)+1,amount:v.amount})))) return;
    if (v.cost > 0 && !(await act(db.rpc('add_ticket_cost',{p_ticket:id,p_description:v.costName,p_amount:v.cost,p_key:crypto.randomUUID()})))) return;
    if (then) await act(db.rpc('change_status',{p_ticket:id,p_to:then})); };
  const quote = (label:string, then?:string) => <QuoteForm label={label} pct={pct} existingCost={costSum} busy={busy} onSubmit={doQuote(then)}/>;
  const B = (label:string, fn:()=>void, cls='') => <button className={cls} disabled={busy} onClick={fn}>{label}</button>;

  // The one thing to do now, per status.
  let title = NEXT[s], hint = '', body: React.ReactNode = null;
  const price = quote('ابعت السعر للموافقة','awaiting_approval');
  const done = async (cash:boolean) => { if (!inv && !(await act(db.rpc('finalize_invoice',{p_ticket:id})))) return;
    if (cash && left! > 0) { payKey.current ||= crypto.randomUUID(); if (!(await act(db.rpc('record_payment',{p_ticket:id,p_amount:left,p_method:'cash',p_key:payKey.current})))) return; payKey.current = null; }
    await go('delivered')(); };
  if (t.is_warranty && (s==='received' || s==='diagnosing')) { title = 'شغل ضمان: افحص وصلّح'; hint = 'السعر صفر على العميل. سجّل أي قطعة اشتريتها في «حسابات الجهاز» عشان الخسارة تظهر في «فين بخسر؟».'; body = B('ابدأ الفحص والإصلاح', go(...(s==='received' ? ['diagnosing'] : []), 'awaiting_approval','queued','in_progress')); }
  else if (s==='received' || s==='diagnosing') { title = 'افحص واكتب السعر'; hint = 'اكتب السعر للعميل وتمن القطعة عليك، وتحت هتشوف الربح ونصيبك.';
    body = <QuoteForm label="حفظ السعر" pct={pct} existingCost={costSum} busy={busy} onSubmit={async v=>{
      if (s==='received' && !(await act(db.rpc('change_status',{p_ticket:id,p_to:'diagnosing'})))) return;
      await doQuote('awaiting_approval')(v); }}/>; }
  else if (s==='awaiting_approval') {
    if (q?.status==='approved') { title = 'العميل وافق'; body = B('ابدأ الإصلاح', go('queued','in_progress')); }
    else if (q?.status==='pending') { title = 'مستني رد العميل'; hint = `السعر ${money(q.amount)}`; body = <div className="btns">
      <button onClick={()=>open(wa(t.customers.phone, quoteMsg(t.customers.full_name, t.brand+' '+t.model, q.amount, link)))}>ابعت واتساب</button>
      {B('وافق، ابدأ الإصلاح', async()=>{ if (await act(db.rpc('decide_quote',{p_quote:q.id,p_approve:true}))) await go('queued','in_progress')(); },'ghost')}
      {B('رفض', ()=>act(db.rpc('decide_quote',{p_quote:q.id,p_approve:false})),'ghost')}</div>; }
    else { title = 'العميل رفض'; hint = 'اكتب سعر جديد أو الغِ الجهاز.'; body = price; } }
  else if (s==='queued' || s==='awaiting_parts') { title = 'ابدأ الإصلاح'; body = B('ابدأ', s==='queued' ? go('in_progress') : go('queued','in_progress')); }
  else if (s==='in_progress' || s==='testing') { title = 'صلّح وجرّب الجهاز'; hint = 'لو اشتريت أو صرفت قطعة سجّل تكلفتها في «حسابات الجهاز» قبل ما تخلّص.';
    body = B('الجهاز جاهز', s==='testing' ? go('ready') : go('testing','ready')); }
  else if (s==='ready') { title = 'سلّم الجهاز'; hint = left! > 0 ? `المطلوب ${money(left)}` : 'مدفوع بالكامل';
    body = <>{q?.status==='approved' && !inv && <Breakdown price={Number(q.amount)} cost={costSum} pct={pct}/>}<div className="btns">{B(left! > 0 ? 'استلمت الفلوس وسلّمت' : 'سلّمت الجهاز', ()=>done(true))}{left! > 0 && B('سلّمت والفلوس عليه', ()=>done(false),'ghost')}</div></>; }
  else { hint = s==='delivered' ? 'الجهاز اتسلم للعميل.' : 'الجهاز ملغي.'; }

  return <><div className="receipt"><h1>إيصال استلام رقم {num(t)}</h1>
      {[['التاريخ',when(t.received_at)],['العميل',t.customers.full_name+' - '+t.customers.phone],['الجهاز',t.brand+' '+t.model],['IMEI',t.imei],['الشكوى',t.complaint],['الحالة عند الاستلام',t.condition_in],['الملحقات',t.accessories],['السعر',q ? money(q.amount) : 'بعد الفحص'],['المدفوع',money(paid)]].map(([k,v])=><p key={k}><b>{k}: </b>{v||'-'}</p>)}<p>توقيع العميل: ........................</p></div>

    <div className="tk cq">
      <Link href="/tickets" className="back"><span aria-hidden="true">→ </span>كل الأجهزة</Link>
      <div className="tk-head" data-g={g?.key ?? s}><div><h1><bdi>{t.brand} {t.model}</bdi></h1><p>إيصال {num(t)} · <bdi>{t.customers.full_name}</bdi> · <a href={'tel:'+t.customers.phone}><bdi dir="ltr">{t.customers.phone}</bdi></a></p><p className="cmp">{t.complaint}</p><p className="px-badges"><WarrantyBadge t={t} soon={shop.warranty_soon_days}/></p></div>
        <span className="chip" style={{ borderColor: g?.color }}><i style={{ background: g?.color }}/>{AR[s]}</span></div>
      <Steps status={s}/>

      <div className="tk-cols"><div className="tk-main">
      <ClaimsBanner claims={claims ?? []} t={t} act={act} busy={busy}/>
      <section className="next"><small>الخطوة الجاية</small><h2>{title}</h2>{hint && <p>{hint}</p>}{body}
        {CANCELABLE.includes(s) && <button className="link danger" disabled={busy} onClick={()=> sure ? go('cancelled')() : setSure(true)}>{sure ? 'متأكد؟ اضغط تاني للإلغاء' : 'إلغاء الجهاز'}</button>}</section>

      {!['delivered','cancelled'].includes(s) && <FaultPicker value={t.fault} busy={busy} onPick={slug=>act(db.from('repair_tickets').update({fault:slug}).eq('id',id))}/>}

      <div className="tk-tools">
        <button onClick={()=>open(wa(t.customers.phone, statusMsg(t.customers.full_name, t.brand+' '+t.model, num(t), AR[s], link)))}>إرسال الحالة واتساب</button>
        <button className="ghost" onClick={()=>(navigator.clipboard?.writeText(link) ?? Promise.reject()).then(()=>toast('اتنسخ رابط المتابعة'),()=>toast('مقدرناش ننسخ الرابط، انسخه بإيدك: '+link,false))}>نسخ رابط المتابعة</button>
        <button className="ghost" onClick={()=>print()}>طباعة الإيصال</button></div>
      </div><div className="tk-side">

      <Finance t={t} q={q} inv={inv} moves={moves} costs={costs} paid={paid} left={left} act={act} busy={busy}/>
      <RewardPanel t={t} q={q} inv={inv} act={act} busy={busy}/>
      <UpdateComposer t={t} num={num(t)} link={link}/>
      <WarrantyPanel t={t} act={act} busy={busy}/>
      <DevicePanel t={t} act={act} busy={busy}/>

      {!inv && ['queued','in_progress','testing','awaiting_parts'].includes(s) && <details className="fold" open={s==='in_progress'}><summary>صرف قطعة غيار</summary>
        <form className="inline" onSubmit={async e=>{const f=e.currentTarget, v=values(e); partKey.current ||= crypto.randomUUID();
          if (await act(db.rpc('move_stock',{p_part:v.part,p_kind:'consume',p_qty:Number(v.qty),p_key:partKey.current,p_ticket:id}))) { partKey.current=null; f.reset(); }}}>
          <select name="part" required>{parts?.map((p:any)=><option key={p.id} value={p.id}>{p.name} (متاح {p.qty})</option>)}</select><input name="qty" type="number" min="1" defaultValue="1"/><button>صرف</button></form></details>}

      <details className="fold"><summary>تسجيل دفعة / تعديل السعر</summary>
        <form className="inline" onSubmit={async e=>{const f=e.currentTarget, v=values(e); payKey.current ||= crypto.randomUUID();
          if (await act(db.rpc('record_payment',{p_ticket:id,p_amount:Number(v.amount),p_method:'cash',p_key:payKey.current}))) { payKey.current=null; f.reset(); }}}>
          <input name="amount" type="number" step="0.01" inputMode="decimal" placeholder="دفعة نقدية (بالسالب للاسترداد)" required/><button className="ghost">تسجيل دفعة</button></form>
        {!inv && q && s!=='diagnosing' && <>{quote('تعديل السعر (سعر جديد)')}</>}</details>

      <details className="fold"><summary>اللي العميل بيشوفه</summary>
        <form className="inline" onSubmit={e=>{const v=values(e); act(db.from('repair_tickets').update({public_work:v.w}).eq('id',id));}}><input name="w" defaultValue={t.public_work||''} required/><button>حفظ</button></form></details>

      <details className="fold ba-fold" open={['ready','delivered'].includes(s) && !t.show_in_gallery}><summary><span>صور قبل وبعد</span><em className={t.show_in_gallery ? 'on' : ''}>{t.show_in_gallery ? 'معروض للعملاء' : t.photo_before && t.photo_after ? 'جاهز للنشر' : 'مش مضاف'}</em></summary>
        <BeforeAfterEditor t={t} onSaved={reload}/>
        <Link href="/gallery" className="ba-all">كل الشغل المعروض ←</Link></details>

      <details className="fold"><summary>السجل وتغيير الحالة بإيدك</summary>
        {[...t.status_history].sort((a:any,b:any)=>a.id-b.id).map((h:any)=><div key={h.id} className="logrow"><span>{AR[h.to_status]}</span><small>{when(h.changed_at)}</small></div>)}
        <div className="btns">{next?.filter((x:any)=>x.f===s).map((x:any) => <button key={x.t} className="ghost" disabled={busy} onClick={go(x.t)}>{AR[x.t]}</button>)}</div></details>
      </div></div>
    </div></>;
}
