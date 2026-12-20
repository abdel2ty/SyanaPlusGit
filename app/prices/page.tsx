'use client';
import { useState } from 'react';
import { LuTag } from 'react-icons/lu';
import { Empty, Loader, PageHero } from '@/components/ui';
import { db, run, useData, fold, cairoDay } from '@/lib/db';
import { DIAGS, diagOf } from '@/lib/diagnosis';
import { TIERS, tierName } from '@/lib/tiers';

const num = (n: any) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
// Owner-only price table behind the public estimate page. Empty on purpose: the public page shows no number until you add one.
export default function Prices() {
  const [rows, reload] = useData(() => db.from('price_table').select('*').order('brand').order('model'));
  const [stats] = useData(() => db.from('estimate_stats').select('*').gte('day', cairoDay(Date.now() - 30 * 864e5)).limit(1000));
  const [q, setQ] = useState(''), [sure, setSure] = useState<string | null>(null), [form, setForm] = useState({ brand: '', model: '', fault: '', tier: 'premium', min: '', max: '' });
  if (!rows || !stats) return <Loader/>;
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }));
  const list = rows.filter((r: any) => fold(`${r.brand} ${r.model} ${diagOf(r.fault)?.title}`).includes(fold(q)));
  const miss: Record<string, any> = {}; stats.filter((x: any) => !x.found).forEach((x: any) => { const k = x.model_key + x.fault; (miss[k] ||= { ...x, hits: 0 }).hits += x.hits; });
  const missing = Object.values(miss).sort((a: any, b: any) => b.hits - a.hits).slice(0, 8);
  const ok = form.brand.trim() && form.model.trim() && form.fault && Number(form.min) >= 0 && Number(form.max) >= Number(form.min) && form.max !== '';
  return <div className="cq list-page"><PageHero plain icon={LuTag} title="جدول الأسعار" sub="الأسعار اللي العميل بيشوفها في صفحة «اعرف السعر». من غير سعر هنا، العميل بيشوف «هنقولك بعد الفحص»."/>
    <form className="grp px-pform" onSubmit={async e => { e.preventDefault(); if (!ok) return;
      if (await run(db.rpc('set_price', { p_brand: form.brand, p_model: form.model, p_fault: form.fault, p_tier: form.tier, p_min: Number(form.min), p_max: Number(form.max) }), 'اتحفظ السعر')) { setForm(f => ({ ...f, min: '', max: '' })); reload(); } }}>
      <label>الشركة<input value={form.brand} onChange={e => set('brand', e.target.value)} placeholder="Samsung" required/></label>
      <label>الموديل<input value={form.model} onChange={e => set('model', e.target.value)} placeholder="A52" required/></label>
      <label>العطل<select value={form.fault} onChange={e => set('fault', e.target.value)} required><option value="" disabled>اختار</option>{DIAGS.map(d => <option key={d.slug} value={d.slug}>{d.title}</option>)}</select></label>
      <label>جودة القطعة<select value={form.tier} onChange={e => set('tier', e.target.value)}>{TIERS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      <label>من (جنيه)<input type="number" min="0" step="1" inputMode="decimal" value={form.min} onChange={e => set('min', e.target.value)} required/></label>
      <label>لحد (جنيه)<input type="number" min="0" step="1" inputMode="decimal" value={form.max} onChange={e => set('max', e.target.value)} required/></label>
      <button disabled={!ok}>حفظ السعر</button>{form.max !== '' && Number(form.max) < Number(form.min) && <small role="alert">«لحد» لازم يكون أكبر من «من».</small>}</form>
    {missing.length > 0 && <section className="px-miss"><h2 className="px-h2">بيسألوا عن سعرهم ومفيش عندك (٣٠ يوم)</h2>{missing.map((m: any) => <button type="button" key={m.model_key + m.fault} className="logrow" onClick={() => setForm(f => ({ ...f, brand: m.brand, model: m.model, fault: m.fault }))}><span><bdi>{m.brand} {m.model}</bdi> · {diagOf(m.fault)?.title}</span><small><bdi>{m.hits}</bdi> مرة · اضغط تملاه فوق</small></button>)}</section>}
    <input className="search" type="search" aria-label="بحث في الأسعار" placeholder="ابحث بالموديل أو العطل" value={q} onChange={e => setQ(e.target.value)}/>
    {!list.length && <Empty icon={LuTag} title={q.trim() ? 'مفيش سعر بالبحث ده' : 'لسه مفيش أسعار'} sub={q.trim() ? undefined : 'ضيف أول سعر من الفورم اللي فوق.'}/>}
    {list.map((r: any) => <div className="trow px-prow" key={r.id}><span><b><bdi>{r.brand} {r.model}</bdi></b><small>{diagOf(r.fault)?.title} · {tierName(r.tier)}</small></span>
      <span className="st"><b><bdi>{num(r.price_min)} – {num(r.price_max)}</bdi></b></span>
      <span className="px-pact"><button type="button" className="ghost" onClick={() => setForm({ brand: r.brand, model: r.model, fault: r.fault, tier: r.tier, min: String(r.price_min), max: String(r.price_max) })}>تعديل</button>
        <button type="button" className="ghost" onClick={async () => { if (sure !== r.id) return setSure(r.id); setSure(null); if (await run(db.rpc('remove_price', { p_id: r.id }), 'اتمسح السعر')) reload(); }}>{sure === r.id ? 'متأكد؟' : 'مسح'}</button></span></div>)}
  </div>;
}
