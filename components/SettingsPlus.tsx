'use client';
import { useState } from 'react';
import { db, run, useData } from '@/lib/db';
import { DIAGS, diagOf } from '@/lib/diagnosis';

const faultSelect = (name: string) => <select name={name} required defaultValue="" aria-label="العطل">{<option value="" disabled>اختار العطل</option>}{DIAGS.map(d => <option key={d.slug} value={d.slug}>{d.title}</option>)}</select>;

// Warranty: default length, "ending soon" window, the cover sentence, and optional per-repair-type lengths. Owner only (RLS + require_role).
export function WarrantySettings({ s, reload }: { s: any; reload: () => void }) {
  const [defs, load] = useData(() => db.from('warranty_defaults').select('*').order('fault'));
  if (!defs) return null;
  return <section><h3 aria-level={2}>الضمان</h3>
    <form className="fields" onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget);
      if (await run(db.from('shop_settings').update({ warranty_days: Number(f.get('d')), warranty_soon_days: Number(f.get('s')), warranty_cover: String(f.get('c')).trim() }).eq('id', true).select().single())) reload(); }}>
      <label>مدة الضمان الافتراضية (يوم). 0 = من غير ضمان<input name="d" type="number" min="0" max="3650" inputMode="numeric" defaultValue={s.warranty_days} required/></label>
      <label>نبّهني قبل الانتهاء بكام يوم<input name="s" type="number" min="1" max="365" inputMode="numeric" defaultValue={s.warranty_soon_days} required/></label>
      <label>الضمان بيغطي (بيظهر للعميل)<input name="c" maxLength={200} defaultValue={s.warranty_cover} required/></label>
      <button>حفظ</button></form>
    <h3>مدة مختلفة لنوع تصليح</h3>
    {defs.map((d: any) => <div className="row" key={d.fault}><span>{diagOf(d.fault)?.title ?? d.fault}</span><span><bdi>{d.days}</bdi> يوم</span>
      <button className="ghost" onClick={async () => { if (await run(db.rpc('set_warranty_default', { p_fault: d.fault, p_days: null }), 'اتشالت')) load(); }}>شيل</button></div>)}
    <form className="inline" onSubmit={async e => { e.preventDefault(); const f = e.currentTarget, v = new FormData(f); if (await run(db.rpc('set_warranty_default', { p_fault: v.get('f'), p_days: Number(v.get('n')) }))) { f.reset(); load(); } }}>
      {faultSelect('f')}<input name="n" type="number" min="0" max="3650" inputMode="numeric" placeholder="يوم" aria-label="عدد الأيام" required/><button className="ghost">إضافة</button></form></section>;
}

// Reminders: how long after delivery each repair type is reminded. No rule = no reminder.
export function ReminderSettings() {
  const [rules, load] = useData(() => db.from('reminder_rules').select('*').order('fault'));
  if (!rules) return null;
  const save = async (fault: string, days: number, enabled: boolean) => { if (await run(db.rpc('set_reminder_rule', { p_fault: fault, p_days: days, p_enabled: enabled }))) load(); };
  return <section><h3 aria-level={2}>التذكيرات بعد التسليم</h3>
    <small>بتظهر في «تذكيرات النهارده» وإنت اللي بتبعت الواتساب. العطل لازم يكون متحدد على الجهاز.</small>
    {rules.map((r: any) => <form className="inline px-rule" key={r.fault + r.days + r.enabled} onSubmit={e => { e.preventDefault(); save(r.fault, Number(new FormData(e.currentTarget).get('n')), r.enabled); }}>
      <b>{diagOf(r.fault)?.title ?? r.fault}</b><input name="n" type="number" min="1" max="730" inputMode="numeric" defaultValue={r.days} aria-label={`بعد كام يوم: ${diagOf(r.fault)?.title}`}/><span>يوم</span>
      <button className="ghost">حفظ</button>
      <button type="button" className="ghost" onClick={() => save(r.fault, r.days, !r.enabled)}>{r.enabled ? 'وقّف' : 'شغّل'}</button>
      <button type="button" className="ghost" onClick={async () => { if (await run(db.rpc('set_reminder_rule', { p_fault: r.fault, p_days: null, p_enabled: false }), 'اتشالت')) load(); }}>شيل</button></form>)}
    <form className="inline" onSubmit={e => { e.preventDefault(); const f = e.currentTarget, v = new FormData(f); save(String(v.get('f')), Number(v.get('n')), true).then(() => f.reset()); }}>
      {faultSelect('f')}<input name="n" type="number" min="1" max="730" inputMode="numeric" placeholder="بعد كام يوم" aria-label="بعد كام يوم" required/><button className="ghost">إضافة</button></form></section>;
}

// Referral reward: a fixed discount in EGP or points (1 point = X EGP). 0 switches referral rewards off.
export function RewardSettings({ s, reload }: { s: any; reload: () => void }) {
  const [kind, setKind] = useState<string>(s.reward_kind);
  return <section><h3 aria-level={2}>مكافأة الإحالة</h3>
    <form className="fields" onSubmit={async e => { e.preventDefault(); const f = new FormData(e.currentTarget);
      if (await run(db.from('shop_settings').update({ reward_kind: kind, reward_value: Number(f.get('v')), point_value: Number(f.get('p') || s.point_value) }).eq('id', true).select().single())) reload(); }}>
      <label>نوع المكافأة<select value={kind} onChange={e => setKind(e.target.value)}><option value="discount">خصم ثابت (جنيه)</option><option value="points">نقاط</option></select></label>
      <label>{kind === 'points' ? 'عدد النقط لكل طرف' : 'قيمة الخصم لكل طرف (جنيه)'}. 0 = مقفولة<input name="v" type="number" min="0" step="0.01" inputMode="decimal" defaultValue={s.reward_value} required/></label>
      {kind === 'points' && <label>قيمة النقطة بالجنيه<input name="p" type="number" min="0.01" step="0.01" inputMode="decimal" defaultValue={s.point_value} required/></label>}
      <button>حفظ</button></form>
    <small>بتتصرف للمُحيل وللعميل الجديد لما أول جهاز للعميل الجديد يتسلّم. مرة واحدة لكل عميل جديد.</small></section>;
}
