'use client';
import { useEffect, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuBadgeCheck, LuEye, LuEyeOff, LuShieldCheck, LuShieldX, LuWrench } from 'react-icons/lu';
import { Loader, SubTop } from '@/components/ui';
import { Thumb, Lightbox } from '@/components/Photo';
import { db, when, wa } from '@/lib/db';
import { useShop } from '@/lib/shop';
import { diagOf } from '@/lib/diagnosis';
import { tierName } from '@/lib/tiers';
import { passportAsk } from '@/lib/msgs';
import { countdown, daysLeft, dateAr } from '@/lib/warranty';

// Public, read-only device passport. Everything shown comes from public_passport(): no name, phone, full IMEI, prices or notes exist in its answer.
export default function Passport() {
  const [p, setP] = useState<any>(undefined), [buyer, setBuyer] = useState(false), [big, setBig] = useState<{ src: string; alt: string } | null>(null), [fail, setFail] = useState(false);
  const shop = useShop();
  const load = async () => {
    const q = new URLSearchParams(location.search); setBuyer(q.get('buyer') === '1');
    const t = q.get('t') || '';
    if (!/^[0-9a-f-]{36}$/i.test(t)) return setP({ ok: false });
    const { data, error } = await db.rpc('public_passport', { p_token: t });
    if (error) { setFail(true); return; } setFail(false); setP(data);
  };
  useEffect(() => { load(); }, []);
  if (fail) return <section className="px-pp"><SubTop/><div className="tk2-card tk2-lost"><h1>مقدرناش نفتح الجواز</h1><p>اتأكد إن النت شغال وجرّب تاني.</p><button type="button" onClick={() => { setFail(false); setP(undefined); load(); }}>جرّب تاني</button></div></section>;
  if (p === undefined) return <Loader/>;
  if (!p.ok) return <section className="px-pp"><SubTop/><div className="tk2-card tk2-lost"><h1>الجواز ده مش متاح</h1><p>اللينك ممكن يكون غلط أو صاحب الجهاز قفل الجواز. اطلب منه لينك جديد.</p></div></section>;
  const d = p.device, name = `${d.brand} ${d.model}`, reps: any[] = p.repairs, soon = shop.warranty_soon_days || 14;
  const live = reps.find(r => ['active', 'soon'].includes(r.warranty?.state));
  return <section className={'px-pp' + (buyer ? ' buyer' : '')}>
    <SubTop/>
    <div className="tk2-card px-pp-head">
      <p className="px-ver"><LuBadgeCheck aria-hidden="true"/>اتصلّح وموثّق عند صيانة بلس</p>
      <h1><bdi>{name}</bdi></h1>
      <dl className="px-facts">
        {d.imei_last4 && <div><dt>آخر 4 أرقام من IMEI</dt><dd><bdi dir="ltr">{d.imei_last4}</bdi></dd></div>}
        {p.since && <div><dt>أول صيانة عندنا</dt><dd><bdi>{dateAr(p.since)}</bdi></dd></div>}
        <div><dt>عدد الصيانات</dt><dd><bdi>{reps.length}</bdi></dd></div>
      </dl>
      {live && <p className="px-w-ok"><LuShieldCheck aria-hidden="true"/> {countdown(daysLeft(live.warranty.ends_at))} (لحد <bdi>{dateAr(live.warranty.ends_at)}</bdi>)</p>}
    </div>
    <h2 className="px-h2">سجل الصيانة</h2>
    {!reps.length && <div className="tk2-card"><p>مفيش صيانات مسلّمة على الجهاز ده لسه.</p></div>}
    <ol className="px-reps">{reps.map((r, i) => { const fault = diagOf(r.fault)?.title, w = r.warranty?.state;
      return <li key={i} className="tk2-card">
        <p className="px-rep-h"><LuWrench aria-hidden="true"/><b>{r.work || fault || 'صيانة'}</b>{r.followup && <span className="px-wb work">شغل ضمان</span>}</p>
        <small><bdi>{when(r.done_at)}</bdi></small>
        {(r.part || r.tier) && <p className="px-part">{r.part && <span>القطعة: <bdi>{r.part}</bdi></span>}{r.tier && <span className={'px-tier ' + r.tier}>{tierName(r.tier)}</span>}</p>}
        {w && w !== 'none' && <p className={'px-wline ' + w}>{w === 'void' ? <LuShieldX aria-hidden="true"/> : <LuShieldCheck aria-hidden="true"/>}{w === 'expired' ? 'الضمان انتهى' : w === 'void' ? 'الضمان ملغي' : countdown(daysLeft(r.warranty.ends_at))}</p>}
        {(r.before || r.after) && <div className="px-thumbs">{[['قبل', r.before], ['بعد', r.after]].filter(x => x[1]).map(([l, u]: any) => <figure key={l}><Thumb src={u} alt={`${l} الصيانة: ${name}`} onOpen={(src, alt) => setBig({ src, alt })}/><figcaption>{l}</figcaption></figure>)}</div>}
      </li>; })}</ol>
    <a className="tk2-wa" href={wa(shop.whatsapp, passportAsk(name, d.imei_last4))} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>اتأكد من صيانة بلس على واتساب</a>
    <button type="button" className="px-mode" aria-pressed={buyer} onClick={() => setBuyer(v => !v)}>{buyer ? <><LuEyeOff aria-hidden="true"/>خروج من وضع المشتري</> : <><LuEye aria-hidden="true"/>اعرض الجهاز للمشتري</>}</button>
    {buyer && <small className="px-note">وضع المشتري: عرض فقط. مفيش بيانات شخصية ولا أسعار.</small>}
    <Lightbox photo={big} onClose={() => setBig(null)}/>
  </section>;
}
