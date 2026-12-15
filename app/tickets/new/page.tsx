'use client';
import { LuClipboardPlus } from 'react-icons/lu';
import { PageHero } from '@/components/ui';
import { db, run, values } from '@/lib/db';
const MAIN = [['phone','رقم الموبايل'],['full_name','اسم العميل'],['device','الجهاز (مثال: Samsung A52)'],['complaint','المشكلة']];
const QUICK: Record<string,string[]> = {
  device: ['Samsung','iPhone','Oppo','Xiaomi','Realme','Huawei','Honor','Infinix','Tecno','Vivo','Nokia','Motorola','Lenovo','Itel'],
  complaint: ['الشاشة مكسورة','شاشة سودا','اللمس مش شغال','البطارية','مش بيشحن','مش بيفتح','بيسخن','بيهنج','وقع في المية','مفيش صوت','الميكروفون','السماعة','الكاميرا','البصمة','مفيش شبكة','واي فاي','الضهر مكسور','فورمات / سوفت وير','بيعمل ريستارت','الاسبيكر'],
};
const digits = (v:string) => v.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[\s-]/g,'');
// Returning customer: typing the phone fills the name.
const fill = async (e:any) => { const i = e.target, form = i.form; i.value = digits(i.value);
  const { data } = await db.from('customers').select('full_name').eq('phone', i.value).maybeSingle();
  const name = form.elements.namedItem('full_name'); if (data && !name.value) name.value = data.full_name; };
const EXTRA = [['imei','IMEI'],['condition_in','حالة الجهاز'],['accessories','الملحقات']];
export default function New() {
  return <div className="cq new-page"><PageHero plain icon={LuClipboardPlus} title="استلام جهاز" sub="بيانات العميل والجهاز والعطل، وبيتسجل في ثواني."/><form className="intake" onSubmit={async e => {
    const { full_name, phone, device, ...rest } = values(e);
    const [brand, ...model] = device.trim().split(/\s+/);
    const ticket = { ...rest, brand, model: model.join(' '), public_work: 'صيانة' };
    let { data: c, error } = await db.from('customers').select('id').eq('phone',phone).maybeSingle();
    if (error) return alert(error.message);
    if (!c) c = await run(db.from('customers').insert({full_name,phone}).select('id').single());
    if (!c) return;
    const t = await run(db.from('repair_tickets').insert({...ticket, customer_id:c.id}).select('id').single());
    if (t) location.href = '/tickets/'+t.id;
  }}>
    <div className="grp">{MAIN.map(([n,l]) => <div className="fld" key={n}><label>{l}<input name={n} required inputMode={n==='phone'?'tel':undefined} autoComplete="off" onBlur={n==='phone' ? fill : undefined}/></label>
      {QUICK[n] && <div className="quick-chips">{QUICK[n].map(v => <button type="button" key={v} onClick={e => { const i = e.currentTarget.form!.elements.namedItem(n) as HTMLInputElement; if (n==='device') i.value = v + ' '; else if (!i.value.includes(v)) i.value = i.value.trim() ? i.value.trim() + '، ' + v : v; i.focus(); }}>{v}</button>)}</div>}</div>)}</div>
    <details className="fold"><summary>تفاصيل إضافية (اختياري)</summary>{EXTRA.map(([n,l]) => <label key={n}>{l}<input name={n} autoComplete="off"/></label>)}</details>
    <button className="intake-go">استلام الجهاز</button></form></div>;
}
