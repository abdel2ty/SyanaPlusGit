'use client';
import { useState } from 'react';
import { db, run, values, useData, when } from '@/lib/db';
import { Loader, PageHero } from '@/components/ui';
import { LuSlidersHorizontal } from 'react-icons/lu';
import { ReminderSettings, RewardSettings, WarrantySettings } from '@/components/SettingsPlus';

const r2 = (n: number) => Math.round(n * 100) / 100;
const pctText = (n: number) => String(r2(n));

// نسبة المحل من الربح (الربح = الإيراد - التكلفة المباشرة). تظهر للمالك فقط.
function ProfitSplit() {
  const [rules, reload] = useData(() => db.from('profit_sharing_rules').select('*').order('created_at', { ascending: false }));
  const [input, setInput] = useState<number | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  if (!rules?.length) return null;

  const current = r2(100 - Number(rules[0].technician_pct));
  const shopPct = input ?? current;

  return <section><h3 aria-level={2}>نسبة المحل من الربح</h3>
    <form className="pct" onSubmit={async e => {
      e.preventDefault();
      if (await run(db.rpc('set_profit_split', { p_shop_pct: shopPct, p_apply_open: applyOpen }))) { setInput(null); setApplyOpen(false); reload(); } }}>
      <div className="pct-two"><span>المحل<b>{pctText(shopPct)}%</b></span><span>نصيبي<b>{pctText(100 - shopPct)}%</b></span></div>
      <input type="range" min="0" max="100" step="1" value={shopPct} aria-label="نسبة المحل من الربح" onChange={e => setInput(Number(e.target.value))}/>
      <label className="check">
        <input type="checkbox" checked={applyOpen} onChange={e => setApplyOpen(e.target.checked)}/>
        طبّق النسبة الجديدة على الأجهزة المفتوحة اللي لسه معملتلهاش فاتورة
      </label>
      <small>من غير الاختيار ده النسبة الجديدة هتمشي على الأجهزة اللي هتستلمها من دلوقتي. الفواتير القديمة مش بتتغير.</small>
      <button disabled={shopPct === current && !applyOpen}>حفظ النسبة</button></form>
    {rules.length > 1 && <><h3>سجل التغييرات</h3>
      {rules.map((r: any) => <div className="row" key={r.id}><span>{when(r.created_at)}</span><span>المحل {pctText(100 - Number(r.technician_pct))}%</span><span>نصيبي {pctText(Number(r.technician_pct))}%</span></div>)}</>}
  </section>;
}

export default function Settings() {
  const [s, reload] = useData(() => db.from('shop_settings').select('*').single());
  if (!s) return <Loader/>;
  return <div className="set-page cq"><PageHero plain icon={LuSlidersHorizontal} title="الإعدادات" sub="نسبة الربح والضمان والتذكيرات وبيانات التواصل."/><div className="set-grid">
    <ProfitSplit/>
    {'warranty_days' in s && <WarrantySettings s={s} reload={reload}/>}
    {'reward_kind' in s && <RewardSettings s={s} reload={reload}/>}
    <ReminderSettings/>
    <section><h3 aria-level={2}>بيانات التواصل</h3><form className="fields" onSubmit={async e => { const v = values(e);
      if (await run(db.from('shop_settings').update({ contact_name: v.name.trim(), whatsapp: v.phone.replace(/[\s-]/g, '') }).eq('id', true).select().single())) reload(); }}>
      <label>الاسم<input name="name" defaultValue={s.contact_name} required/></label>
      <label>رقم الواتساب<input name="phone" type="tel" dir="ltr" defaultValue={s.whatsapp} required/></label>
      <button>حفظ</button></form></section>
    <section><h3 aria-level={2}>المحل والمواعيد</h3><form className="fields" onSubmit={async e => { const v = values(e);
      if (await run(db.from('shop_settings').update({ address: v.address.trim() || null, map_url: v.map.trim() || null, photo_url: v.photo.trim() || null, desk_url: v.desk.trim() || null, open_hour: Number(v.open), close_hour: Number(v.close) }).eq('id', true).select().single())) reload(); }}>
      <label>العنوان<input name="address" defaultValue={s.address || ''} maxLength={200}/></label>
      <label>لينك اللوكيشن على خرايط جوجل<input name="map" type="url" dir="ltr" pattern="https://.*" defaultValue={s.map_url || ''}/></label>
      <label>لينك صورة المحل من Cloudinary<input name="photo" type="url" dir="ltr" pattern="https://res\.cloudinary\.com/.*" defaultValue={s.photo_url || ''}/></label>
      <label>لينك صورة مكتبك (خلفية الرئيسية)<input name="desk" type="url" dir="ltr" pattern="https://res\.cloudinary\.com/.*" defaultValue={s.desk_url || ''}/></label>
      {[s.desk_url, s.photo_url].filter(Boolean).map(u => <img key={u} src={u} alt="" style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 12 }}/>)}
      <label>بنفتح الساعة (0 لـ 23)<input name="open" type="number" min={0} max={23} required defaultValue={s.open_hour ?? 12}/></label>
      <label>بنقفل الساعة (1 لـ 24)<input name="close" type="number" min={1} max={24} required defaultValue={s.close_hour ?? 21}/></label>
      <button>حفظ</button></form></section></div></div>;
}
