'use client';
import { useEffect, useRef, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuCalculator } from 'react-icons/lu';
import { Logo, PageHero } from '@/components/ui';
import { db, wa } from '@/lib/db';
import { useShop } from '@/lib/shop';
import { DIAGS, diagOf } from '@/lib/diagnosis';
import { tierName } from '@/lib/tiers';
import { estimateMsg } from '@/lib/msgs';

const BRANDS = ['Samsung', 'iPhone', 'Oppo', 'Xiaomi', 'Realme', 'Huawei', 'Honor', 'Infinix', 'Tecno', 'Vivo'];
const num = (n: any) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });

// Public price ranges. A number is only ever shown when the shop entered it in the admin; otherwise the page says the price comes after the check.
export default function Estimate() {
  const shop = useShop(), out = useRef<HTMLDivElement>(null);
  const [brand, setBrand] = useState(''), [model, setModel] = useState(''), [fault, setFault] = useState('');
  const [names, setNames] = useState<any[]>([]), [res, setRes] = useState<any>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(false);
  useEffect(() => { if (!brand) return setNames([]); db.rpc('price_models', { p_brand: brand }).then(({ data }) => setNames(Array.isArray(data) ? data : [])); }, [brand]);
  const ready = brand.trim() && model.trim() && fault;
  const go = async () => {
    if (!ready) return; setBusy(true); setErr(false); setRes(null);
    const { data, error } = await db.rpc('price_estimate', { p_brand: brand.trim(), p_model: model.trim(), p_fault: fault });
    setBusy(false); if (error || !data?.ok) return setErr(true);
    setRes({ ...data, brand: brand.trim(), model: model.trim(), fault }); setTimeout(() => out.current?.focus(), 50);
  };
  const device = res ? `${res.brand} ${res.model}` : '', ft = res ? diagOf(res.fault)?.title ?? '' : '';
  const line = res?.found ? res.tiers.map((t: any) => `${tierName(t.tier)} ${num(t.min)}–${num(t.max)} جنيه`).join('، ') : '';
  const wlink = res ? wa(shop.whatsapp, estimateMsg(device, ft, line)) : '';
  return <section className="px-est"><Logo/>
    <PageHero icon={LuCalculator} title="اعرف السعر قبل ما تيجي" sub="سعر تقريبي بدون التزام. السعر النهائي بعد الفحص." plain/>
    <form className="tk2-card px-form" onSubmit={e => { e.preventDefault(); go(); }}>
      <fieldset><legend>نوع الموبايل</legend><div className="px-chips">{BRANDS.map(b => <button type="button" key={b} aria-pressed={brand === b} className="px-chip" onClick={() => { setBrand(b); setRes(null); }}>{b}</button>)}</div>
        <label>أو اكتب الشركة<input value={brand} onChange={e => { setBrand(e.target.value); setRes(null); }} maxLength={40} autoComplete="off" placeholder="مثال: Samsung"/></label></fieldset>
      <label>الموديل<input list="px-models" value={model} onChange={e => { setModel(e.target.value); setRes(null); }} maxLength={60} autoComplete="off" placeholder="مثال: A52"/></label>
      <datalist id="px-models">{names.map((n, i) => <option key={i} value={n.model}/>)}</datalist>
      <fieldset><legend>المشكلة</legend><div className="px-chips">{DIAGS.map(d => <button type="button" key={d.slug} aria-pressed={fault === d.slug} className="px-chip" onClick={() => { setFault(d.slug); setRes(null); }}>{d.title}</button>)}</div></fieldset>
      <button type="submit" className="px-go" disabled={!ready || busy}>{busy ? 'بنحسب…' : 'اعرف السعر'}</button>
    </form>
    <div ref={out} tabIndex={-1} aria-live="polite" className="px-res">
      {err && <div className="tk2-card"><p>مقدرناش نجيب السعر. اتأكد إن النت شغال وجرّب تاني، أو كلّمنا على واتساب.</p>
        <a className="tk2-wa" href={wa(shop.whatsapp, estimateMsg(`${brand} ${model}`.trim(), diagOf(fault)?.title ?? ''))} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>كلّمنا على واتساب</a></div>}
      {res && <div className="tk2-card">
        <h2><bdi>{device}</bdi> · {ft}</h2>
        {res.found ? <><ul className="px-tiers">{res.tiers.map((t: any) => <li key={t.tier}><span>{tierName(t.tier)}</span><b><bdi>{num(t.min)} – {num(t.max)} ج.م</bdi></b></li>)}</ul>
            <p className="px-final">السعر النهائي بعد الفحص.</p></>
          : <p className="px-final">هنقولك السعر بعد ما نشوف الجهاز.</p>}
        <a className="tk2-wa" href={wlink} target="_blank" rel="noreferrer" onClick={() => { db.rpc('estimate_wa', { p_brand: res.brand, p_model: res.model, p_fault: res.fault }).then(() => {}, () => {}); }}><FaWhatsapp aria-hidden="true"/>{res.found ? 'احجز / ابعتلنا على واتساب' : 'اسألنا على واتساب'}</a></div>}
    </div></section>;
}
