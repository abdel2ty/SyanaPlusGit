'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LuCopy } from 'react-icons/lu';
import { db, when, useSoft, num, AR } from '@/lib/db';
import { toast } from '@/lib/fx';
import { diagOf } from '@/lib/diagnosis';
import { TIERS, tierName } from '@/lib/tiers';

/** Ticket sidebar: part quality for this repair, the phone's earlier repairs, and its public passport. */
export default function DevicePanel({ t, act, busy }: { t: any; act: (x: PromiseLike<any>) => Promise<any>; busy: boolean }) {
  const [tier, setTier] = useState<string>(t.part_tier || ''), [part, setPart] = useState<string>(t.part_used || '');
  useEffect(() => { setTier(t.part_tier || ''); setPart(t.part_used || ''); }, [t.part_tier, t.part_used]);
  const [hist] = useSoft(() => t.device_id ? db.from('repair_tickets').select('id,no,status,fault,work_done,part_used,part_tier,received_at,is_warranty').eq('device_id', t.device_id).order('received_at', { ascending: false }) : Promise.resolve({ data: [] }), [t.device_id]);
  const [dev, reloadDev] = useSoft(() => t.device_id ? db.from('devices').select('id,passport_token,passport_public').eq('id', t.device_id).limit(1) : Promise.resolve({ data: [] }), [t.device_id]);
  if (!('part_tier' in t)) return null;             // migration 012 not applied yet
  const all: any[] = (hist ?? []).filter((x: any) => x.status !== 'cancelled'), before = all.filter(x => x.id !== t.id && Date.parse(x.received_at) <= Date.parse(t.received_at));
  const same = t.fault ? all.filter(x => x.fault === t.fault && !x.is_warranty && Date.parse(x.received_at) <= Date.parse(t.received_at)).length : 0;
  const d = (dev ?? [])[0], link = d ? `${location.origin}/passport?t=${d.passport_token}` : '';
  return <details className="fold" open={same > 1}><summary><span>جواز الجهاز</span><em>{tier ? tierName(tier) : before.length ? `اتصلّح قبل كده ${before.length}` : 'أول مرة'}</em></summary>
    {same > 1 && <p className="px-alert">ده التصليح رقم {same} لـ «{diagOf(t.fault)?.title}» على الجهاز ده.</p>}
    <fieldset className="px-fs"><legend>جودة القطعة في التصليحة دي (بتظهر في الجواز)</legend>
      <div className="fp-chips">{TIERS.map(([k, n]) => <button key={k} type="button" disabled={busy} aria-pressed={tier === k} className={'fp-chip' + (tier === k ? ' on' : '')} onClick={() => setTier(tier === k ? '' : k)}>{n}</button>)}</div></fieldset>
    <form className="inline" onSubmit={e => { e.preventDefault(); act(db.from('repair_tickets').update({ part_tier: tier || null, part_used: part.trim() || null }).eq('id', t.id)); }}>
      <label className="px-lbl">القطعة اللي اتركّبت (بتظهر في الجواز)<input value={part} maxLength={120} onChange={e => setPart(e.target.value)} placeholder="مثال: شاشة OLED"/></label><button disabled={busy}>حفظ</button></form>
    <h4>تاريخ الجهاز ده</h4>
    {!before.length && <small>مفيش صيانات قبل كده على الجهاز ده.</small>}
    {before.map((x: any) => <Link key={x.id} href={'/tickets/' + x.id} className="logrow px-hist"><span>{diagOf(x.fault)?.title ?? 'صيانة'}{x.part_tier ? ' · ' + tierName(x.part_tier) : ''}{x.is_warranty ? ' · ضمان' : ''}<small>{x.work_done || ''}</small></span><small><bdi>{when(x.received_at)}</bdi> · جهاز {num(x)} · {AR[x.status]}</small></Link>)}
    {d && <><h4>الجواز العام</h4>
      <label className={'px-sw'}><input type="checkbox" role="switch" checked={d.passport_public} disabled={busy} onChange={e => act(db.rpc('set_device_passport', { p_device: d.id, p_on: e.target.checked })).then(() => reloadDev())}/><span>{d.passport_public ? 'شغال: اللي معاه اللينك يشوفه' : 'مقفول'}</span></label>
      {d.passport_public && <div className="btns"><Link className="px-btn" href={`/passport?t=${d.passport_token}&buyer=1`}>شوفه زي المشتري</Link>
        <button type="button" className="ghost" onClick={() => (navigator.clipboard?.writeText(link) ?? Promise.reject()).then(() => toast('اتنسخ لينك الجواز'), () => toast('انسخه بإيدك: ' + link, false))}><LuCopy aria-hidden="true"/>نسخ اللينك</button></div>}</>}
  </details>;
}
