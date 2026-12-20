'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { db, when, useSoft, num, AR } from '@/lib/db';
import { useShop } from '@/lib/shop';
import { countdown, daysLeft, dateAr, W_NAME, wState } from '@/lib/warranty';
import { WarrantyBadge } from './Warranty';

/** Claims waiting on this device: shown above the "next step" card so they are not missed. */
export function ClaimsBanner({ claims, t, act, busy }: { claims: any[]; t: any; act: (x: PromiseLike<any>) => Promise<any>; busy: boolean }) {
  const open = claims.filter(c => c.status === 'new');
  if (!open.length) return null;
  return <section className="px-claims" aria-label="طلبات ضمان">{open.map(c => <div key={c.id}>
    <p><b>ضمان: محتاج فحص</b><small>العميل بعت طلب <bdi>{when(c.created_at)}</bdi>{c.note ? ` · ${c.note}` : ''}</small></p>
    <div className="btns"><button disabled={busy} onClick={async () => { const id = await act(db.rpc('create_warranty_ticket', { p_ticket: t.id, p_claim: c.id })); if (typeof id === 'string') location.href = '/tickets/' + id; }}>افتح تذكرة ضمان (بدون سعر)</button>
      <button className="ghost" disabled={busy} onClick={() => act(db.rpc('reject_warranty_claim', { p_claim: c.id }))}>ارفض الطلب</button></div></div>)}</section>;
}

/** Ticket sidebar: warranty length, state, void switch, walk-in claim, linked warranty jobs. */
export default function WarrantyPanel({ t, act, busy }: { t: any; act: (x: PromiseLike<any>) => Promise<any>; busy: boolean }) {
  const shop = useShop();
  const [defs] = useSoft(() => db.from('warranty_defaults').select('*'));
  const [kids] = useSoft(() => db.from('repair_tickets').select('id,no,ref,status').eq('parent_ticket_id', t.id), [t.id, t.status]);
  const [parent] = useSoft(() => t.parent_ticket_id ? db.from('repair_tickets').select('id,no,ref,brand,model,warranty_days,warranty_ends,warranty_void').eq('id', t.parent_ticket_id).limit(1) : Promise.resolve({ data: [] }), [t.parent_ticket_id]);
  const def: number = (defs ?? []).find((d: any) => d.fault === t.fault)?.days ?? shop.warranty_days ?? 0;
  const [days, setDays] = useState(String(t.warranty_days ?? def)), [why, setWhy] = useState(t.warranty_void_reason || ''), [sure, setSure] = useState(false);
  useEffect(() => { setDays(String(t.warranty_days ?? def)); }, [t.warranty_days, def]);
  useEffect(() => { if (!sure) return; const id = setTimeout(() => setSure(false), 4000); return () => clearTimeout(id); }, [sure]);
  if (!('is_warranty' in t)) return null;           // migration 011 not applied yet
  const delivered = t.status === 'delivered', st = wState(t, shop.warranty_soon_days), left = daysLeft(t.warranty_ends);
  const p = (parent ?? [])[0], pst = p ? wState(p, shop.warranty_soon_days) : 'none';
  const sum = t.is_warranty ? 'شغل ضمان' : delivered ? (st === 'none' ? 'مفيش ضمان' : W_NAME[st]) : 'بيبدأ عند التسليم';
  return <details className="fold" open={t.is_warranty || st === 'soon'}><summary><span>الضمان</span><em>{sum}</em></summary>
    {t.is_warranty && p && <p className="px-info">ده شغل ضمان على جهاز رقم <Link href={'/tickets/' + p.id}>{num(p)}</Link>. السعر صفر، وأي تكلفة هتظهر في «فين بخسر؟». <WarrantyBadge t={p} soon={shop.warranty_soon_days}/></p>}
    {!t.is_warranty && <>
      {delivered && st !== 'none' && <p className="px-info"><WarrantyBadge t={t} soon={shop.warranty_soon_days}/> {(st === 'active' || st === 'soon') && <>{countdown(left)} · لحد <bdi>{dateAr(t.warranty_ends)}</bdi></>}</p>}
      <p className="px-info">بيغطي: {shop.warranty_cover}.</p>
      <form className="inline" onSubmit={e => { e.preventDefault(); act(db.rpc('set_warranty_days', { p_ticket: t.id, p_days: Number(days) })); }}>
        <label className="px-lbl">{delivered ? 'مدة الضمان (يوم) — تقدر تزودها' : 'مدة الضمان بعد التسليم (يوم)'}<input type="number" min="0" max="3650" inputMode="numeric" value={days} onChange={e => setDays(e.target.value)} required/></label>
        <button disabled={busy}>حفظ</button></form>
      {!delivered && <small>الافتراضي: {def > 0 ? `${def} يوم` : 'من غير ضمان'} (من الإعدادات). اكتب 0 لو مفيش ضمان على الجهاز ده.</small>}
      {delivered && st !== 'none' && <form className="inline" onSubmit={e => { e.preventDefault(); act(db.rpc('set_warranty_void', { p_ticket: t.id, p_void: !t.warranty_void, p_reason: why })); }}>
        {!t.warranty_void && <label className="px-lbl">سبب إلغاء الضمان (داخلي، العميل مش بيشوفه)<input value={why} maxLength={200} onChange={e => setWhy(e.target.value)} placeholder="مثال: الجهاز اتبل"/></label>}
        <button className="ghost" disabled={busy}>{t.warranty_void ? 'رجّع الضمان' : 'الغي الضمان'}</button></form>}
      {delivered && (st === 'active' || st === 'soon' || st === 'expired') && <button type="button" className="ghost px-wide" disabled={busy}
        onClick={async () => { if (!sure) return setSure(true); setSure(false); const id = await act(db.rpc('create_warranty_ticket', { p_ticket: t.id, p_claim: null })); if (typeof id === 'string') location.href = '/tickets/' + id; }}>
        {sure ? (st === 'expired' ? 'الضمان منتهي، متأكد؟ اضغط تاني' : 'متأكد؟ اضغط تاني لفتح تذكرة ضمان') : 'سجّل طلب ضمان (العميل جه بنفسه)'}</button>}</>}
    {(kids ?? []).length > 0 && <><h4>شغل ضمان على الجهاز ده</h4>{kids.map((k: any) => <Link key={k.id} href={'/tickets/' + k.id} className="logrow"><span>جهاز رقم {num(k)}</span><small>{AR[k.status]}</small></Link>)}</>}
  </details>;
}
