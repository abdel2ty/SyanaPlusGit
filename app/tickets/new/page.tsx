'use client';
import { useRef, useState } from 'react';
import { LuClipboardPlus } from 'react-icons/lu';
import { PageHero } from '@/components/ui';
import { db, run, values } from '@/lib/db';
import { toast } from '@/lib/fx';
const MAIN = [['phone','رقم الموبايل'],['full_name','اسم العميل'],['device','الجهاز (مثال: Samsung A52)'],['complaint','المشكلة']];
const QUICK: Record<string,string[]> = {
  device: ['Samsung','iPhone','Oppo','Xiaomi','Realme','Huawei','Honor','Infinix','Tecno','Vivo','Nokia','Motorola','Lenovo','Itel'],
  complaint: ['الشاشة مكسورة','شاشة سودا','اللمس مش شغال','البطارية','مش بيشحن','مش بيفتح','بيسخن','بيهنج','وقع في المية','مفيش صوت','الميكروفون','السماعة','الكاميرا','البصمة','مفيش شبكة','واي فاي','الضهر مكسور','فورمات / سوفت وير','بيعمل ريستارت','الاسبيكر'],
};
const digits = (v:string) => v.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[\s-]/g,'');
// Returning customer: typing the phone fills the name.
const fill = async (e:any) => { const i = e.target, form = i.form; i.value = digits(i.value); if (!i.value) return;
  const { data } = await db.from('customers').select('full_name').eq('phone', i.value).maybeSingle();
  const name = form.elements.namedItem('full_name'); if (data && !name.value) name.value = data.full_name; };
const EXTRA = [['imei','IMEI'],['condition_in','حالة الجهاز'],['accessories','الملحقات'],['referral','كود الإحالة (لو العميل جاي من حد)']];
export default function New() {
  const [busy,setBusy] = useState(false), lock = useRef(false);
  return <div className="cq new-page"><PageHero plain icon={LuClipboardPlus} title="استلام جهاز" sub="بيانات العميل والجهاز والعطل، وبيتسجل في ثواني."/><form className="intake" aria-busy={busy} onSubmit={async e => {
    const { full_name, phone: rawPhone, device, referral, ...rest } = values(e);
    if (lock.current) return;
    // Same clean-up the phone field does on blur, so pressing Enter straight from the field can never create a second customer for the same number.
    const phone = digits(rawPhone);
    if (!/^\+?\d{8,15}$/.test(phone)) return toast('رقم الموبايل مش مظبوط، اكتبه أرقام بس.', false);
    const [brand, ...model] = device.trim().split(/\s+/);
    const ticket = { ...rest, brand, model: model.join(' '), public_work: 'صيانة' };
    lock.current = true; setBusy(true); let moved = false;
    try {
      let { data: c, error } = await db.from('customers').select('id').eq('phone',phone).maybeSingle();
      if (error) return void toast(error.message, false);
      const isNew = !c;
      if (!c) c = await run(db.from('customers').insert({full_name:full_name.trim(),phone}).select('id').single(), false);
      if (!c) return;
      // Optional referral code: only a brand-new customer can be linked. A wrong code never blocks the intake.
      if (referral?.trim()) { if (isNew) await run(db.rpc('link_referral',{p_customer:c.id,p_code:referral.trim()}), 'اتسجّل كود الإحالة'); else toast('كود الإحالة للعملاء الجدد بس', false); }
      const t = await run(db.from('repair_tickets').insert({...ticket, customer_id:c.id}).select('id').single(), 'اتسجّل الجهاز');
      if (t) { moved = true; location.href = '/tickets/'+t.id; }
    } finally { if (!moved) { lock.current = false; setBusy(false); } }
  }}>
    <div className="grp">{MAIN.map(([n,l]) => <div className="fld" key={n}><label>{l}<input name={n} required inputMode={n==='phone'?'tel':undefined} enterKeyHint="next" autoComplete="off" autoFocus={n==='phone'} onBlur={n==='phone' ? fill : undefined}/></label>
      {QUICK[n] && <div className="quick-chips">{QUICK[n].map(v => <button type="button" key={v} onClick={e => { const i = e.currentTarget.form!.elements.namedItem(n) as HTMLInputElement; if (n==='device') i.value = v + ' '; else if (!i.value.includes(v)) i.value = i.value.trim() ? i.value.trim() + '، ' + v : v; i.focus(); }}>{v}</button>)}</div>}</div>)}</div>
    <details className="fold"><summary>تفاصيل إضافية (اختياري)</summary>{EXTRA.map(([n,l]) => <label key={n}>{l}<input name={n} autoComplete="off"/></label>)}</details>
    <button className="intake-go" disabled={busy}>{busy ? 'بنسجّل الجهاز…' : 'استلام الجهاز'}</button></form></div>;
}
