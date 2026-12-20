'use client';
import { useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuShieldCheck, LuShieldAlert, LuShieldX, LuHourglass } from 'react-icons/lu';
import { db, wa, waAfter } from '@/lib/db';
import { toast } from '@/lib/fx';
import { claimMsg } from '@/lib/msgs';
import { countdown, daysLeft, dateAr, W_NAME, wState } from '@/lib/warranty';

/** Admin: small badge for the ticket page and the list. */
export function WarrantyBadge({ t, soon = 14, claim = false }: { t: any; soon?: number; claim?: boolean }) {
  const s = wState(t, soon), left = daysLeft(t.warranty_ends);
  if (claim) return <span className="px-wb claim">ضمان: محتاج فحص</span>;
  if (t.is_warranty) return <span className="px-wb work">شغل ضمان</span>;
  if (s === 'none' || s === 'pending') return null;
  return <span className={'px-wb ' + s}>{s === 'active' ? `ضمان ${left} يوم` : s === 'soon' ? `ضمان بينتهي بعد ${Math.max(left, 0)} يوم` : W_NAME[s]}</span>;
}

/** Customer: live countdown and the one-tap claim. `w` comes from track_warranty. */
export default function WarrantyCard({ w, refNo, token, device, no, shop, onChange }: { w: any; refNo: string; token: string; device: string; no: any; shop: any; onChange: () => void }) {
  const [busy, setBusy] = useState(false);
  if (!w?.ok || w.state === 'none') return null;
  const left = daysLeft(w.ends_at), live = w.state === 'active' || w.state === 'soon';
  const pct = live && w.days ? Math.max(0, Math.min(100, Math.round((left / w.days) * 100))) : 0;
  const Ic = w.state === 'void' ? LuShieldX : w.state === 'expired' ? LuShieldAlert : w.state === 'pending' ? LuHourglass : LuShieldCheck;
  const claim = () => waAfter((async () => {
    setBusy(true);
    const { data, error } = await db.rpc('claim_warranty', { p_ref: refNo, p_token: token, p_note: null });
    setBusy(false);
    if (error || !data?.ok) toast('مسجّلناش الطلب في التطبيق، بس هنفتحلك واتساب وكلّمنا عليه', false); else { toast('وصلنا طلب الضمان'); onChange(); }
    return wa(shop.whatsapp, claimMsg(device, no, w.ends_at ? dateAr(w.ends_at) : null, left));
  })());
  const open = w.claim === 'new';
  return <div className={'tk2-card px-w ' + w.state} aria-live="polite">
    <p className="px-w-h"><Ic aria-hidden="true"/><b>{w.followup ? 'ضمان التصليحة الأصلية' : 'الضمان'}</b><span>{W_NAME[w.state]}</span></p>
    {w.state === 'pending' && <p>ضمان <bdi>{w.days}</bdi> يوم بيبدأ يوم ما تستلم جهازك.</p>}
    {live && <><strong className="px-w-n">{countdown(left)}</strong><div className="px-bar" role="img" aria-label={`فاضل ${pct}% من مدة الضمان`}><i style={{ width: pct + '%' }}/></div>
      <small>لحد <bdi>{dateAr(w.ends_at)}</bdi> · بيغطي: {w.cover}</small></>}
    {w.state === 'expired' && <p>الضمان خلص يوم <bdi>{dateAr(w.ends_at)}</bdi>. لو عندك مشكلة كلّمنا ونشوفها.</p>}
    {w.state === 'void' && <p>الضمان اتلغى على الجهاز ده. كلّمنا على واتساب نوضحلك.</p>}
    {live && !w.followup && (open
      ? <p className="px-w-ok">طلب الضمان وصلنا وهنفحص جهازك. لو محتاج تضيف حاجة ابعتلنا على واتساب.</p>
      : <button type="button" className="px-claim" disabled={busy} onClick={claim}><FaWhatsapp aria-hidden="true"/>{busy ? 'بنسجّل طلبك…' : 'عندي نفس المشكلة تاني'}</button>)}
    {open && live && <a className="tk2-wa" href={wa(shop.whatsapp, claimMsg(device, no, w.ends_at ? dateAr(w.ends_at) : null, left))} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>كمّل على واتساب</a>}
    {w.claim === 'accepted' && <p className="px-w-ok">فتحنا لجهازك تذكرة ضمان.</p>}
    {w.claim === 'rejected' && <p>آخر طلب ضمان اتقفل. كلّمنا لو محتاج توضيح.</p>}
  </div>;
}
