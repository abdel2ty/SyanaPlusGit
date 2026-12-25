'use client';
import { useEffect, useRef, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuBatteryLow, LuArrowRight, LuCamera, LuPencil, LuSearch, LuDroplet, LuMic, LuPlugZap, LuPower, LuSettings2, LuSignal, LuSmartphone, LuVibrate, LuVolume2 } from 'react-icons/lu';
import Spin from '@/components/Spin';
import { ISSUES } from '@/lib/issues';
import Link from 'next/link';
import { Logo } from '@/components/ui';
import { db, wa } from '@/lib/db';
import { useShop } from '@/lib/shop';
import { DIAGS, diagOf } from '@/lib/diagnosis';
import { tierName } from '@/lib/tiers';
import { estimateMsg } from '@/lib/msgs';

const BRANDS = ['Samsung', 'iPhone', 'Oppo', 'Xiaomi', 'Realme', 'Huawei', 'Honor', 'Infinix', 'Tecno', 'Vivo'];
const num = (n: any) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 });

const ICONS: Record<string, React.ComponentType<any>> = { screen: LuSmartphone, battery: LuBatteryLow, charging: LuPlugZap, water: LuDroplet, power: LuPower, sound: LuVolume2, mic: LuMic, camera: LuCamera, selfie: LuCamera, sim: LuSignal, network: LuSignal, vibration: LuVibrate, wireless: LuPlugZap };

// Public price ranges. A number is only ever shown when the shop entered it in the admin; otherwise the page says the price comes after the check.
export default function Estimate() {
  const shop = useShop(), out = useRef<HTMLDivElement>(null);
  const [brand, setBrand] = useState(''), [model, setModel] = useState(''), [fault, setFault] = useState('');
  const [names, setNames] = useState<any[]>([]), [res, setRes] = useState<any>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(false);
  useEffect(() => { if (!brand) return setNames([]); db.rpc('price_models', { p_brand: brand }).then(({ data }) => setNames(Array.isArray(data) ? data : [])); }, [brand]);
  const ready = brand.trim() && model.trim() && fault;
  const go = async () => {
    if (!ready) return; window.scrollTo({ top: 0, behavior: 'smooth' }); setBusy(true); setErr(false); setRes(null);
    const { data, error } = await db.rpc('price_estimate', { p_brand: brand.trim(), p_model: model.trim(), p_fault: fault });
    setBusy(false); if (error || !data?.ok) return setErr(true);
    setRes({ ...data, brand: brand.trim(), model: model.trim(), fault }); setTimeout(() => out.current?.focus(), 50);
  };
  const [q, setQ] = useState(''), [issue, setIssue] = useState('');
  const device = res ? `${res.brand} ${res.model}` : '', ft = res ? [diagOf(res.fault)?.title, issue].filter(Boolean).join(': ') : '';
  const line = res?.found ? res.tiers.map((t: any) => `${tierName(t.tier)} ${num(t.min)}–${num(t.max)} جنيه`).join('، ') : '';
  const wlink = res ? wa(shop.whatsapp, estimateMsg(device, ft, line)) : '';
  const [step, setStep] = useState(0), [soft, setSoft] = useState(false);
  const hits = q.trim() ? ISSUES.filter(x => x.name.includes(q.trim())).slice(0, 12) : ISSUES.filter(x => x.slug === fault);
  const goto = (n: number) => { setRes(null); setErr(false); setStep(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const picked = diagOf(fault), matches = names.map(n => String(n.model)).filter(m => m.toLowerCase().includes(model.trim().toLowerCase())).slice(0, 8);
  const done = !!res || err;
  const row = (n: number, label: string, value: string) => <button type="button" className="est-row" data-on={!done && step === n} data-set={!!value && (done || step > n)} disabled={!done && n > step} onClick={() => goto(n)}>
    <span>{label}</span><b><bdi>{value && (done || step > n) ? value : '—'}</bdi></b>{(done || step > n) && <LuPencil aria-hidden="true"/>}</button>;
  return <section className="px-est">
    <div className="est-bar"><Link href="/" aria-label="رجوع للرئيسية" className="est-back"><LuArrowRight aria-hidden="true"/></Link><Logo/></div>

    <Spin><div className="est-ticket">
      <h1>اعرف السعر قبل ما تيجي</h1>
      <div className="est-rows">{row(0, 'الجهاز', brand)}{row(1, 'الموديل', model.trim())}{row(2, 'العطل', picked?.label.replace('سوفتوير: ', '') ?? '')}</div>
      <div ref={out} tabIndex={-1} aria-live="polite" className="est-total">
        {res?.found ? res.tiers.map((t: any) => <p key={t.tier}><span>{tierName(t.tier)}</span><b><bdi>{num(t.min)} – {num(t.max)}</bdi><small>ج.م</small></b></p>)
          : res ? <p><span>هنقولك السعر بعد ما نشوف الجهاز.</span></p>
          : err ? <p><span>مقدرناش نجيب السعر. اتأكد إن النت شغال.</span></p>
          : <p><span>السعر التقريبي</span><b className={busy ? 'est-pulse' : ''}>؟<small>ج.م</small></b></p>}
      </div>
    </div></Spin>

    {done ? <div className="est-panel" key="res">
      <p className="est-note">سعر تقريبي بدون التزام. السعر النهائي بعد الفحص.</p>
      <a className="est-cta" href={res ? wlink : wa(shop.whatsapp, estimateMsg(`${brand} ${model}`.trim(), [picked?.title, issue].filter(Boolean).join(': ')))} target="_blank" rel="noreferrer"
        onClick={() => { if (res) db.rpc('estimate_wa', { p_brand: res.brand, p_model: res.model, p_fault: res.fault }).then(() => {}, () => {}); }}><FaWhatsapp aria-hidden="true"/>{res?.found ? 'احجز على واتساب' : 'اسألنا على واتساب'}</a>
      <button type="button" className="est-ghost" onClick={() => { setBrand(''); setModel(''); setFault(''); setIssue(''); setQ(''); goto(0); }}>احسب لجهاز تاني</button>
    </div>
    : <form className="est-panel" key={step} onSubmit={e => { e.preventDefault(); if (step === 1 && model.trim()) goto(2); else if (step === 2) go(); else if (step === 0 && brand.trim()) goto(1); }}>
      <header><small>خطوة {step + 1} من 3</small><h2>{['موبايلك نوعه إيه؟', 'أنهي موديل؟', 'إيه اللي حصل؟'][step]}</h2></header>
      {step === 0 && <>
        <div className="est-brand-grid">{BRANDS.map(b => <button type="button" key={b} aria-pressed={brand === b} onClick={() => { if (b !== brand) setModel(''); setBrand(b); goto(1); }}><bdi>{b}</bdi></button>)}</div>
        <label className="est-field"><LuPencil aria-hidden="true"/><input aria-label="شركة تانية" value={BRANDS.includes(brand) ? '' : brand} onChange={e => setBrand(e.target.value)} maxLength={40} autoComplete="off" placeholder="شركة تانية؟ اكتبها"/></label>
        {brand.trim() && !BRANDS.includes(brand) && <button type="submit" className="est-cta">التالي</button>}</>}
      {step === 1 && <>
        <label className="est-field"><LuSearch aria-hidden="true"/><input aria-label="الموديل" autoFocus value={model} onChange={e => setModel(e.target.value)} maxLength={60} autoComplete="off" placeholder="اكتب الموديل، مثال: A52"/></label>
        {matches.length > 0 && <div className="est-models">{matches.map(m => <button type="button" key={m} onClick={() => { setModel(m); goto(2); }}><bdi>{m}</bdi></button>)}</div>}
        <button type="submit" className="est-cta" disabled={!model.trim()}>التالي</button></>}
      {step === 2 && <>
        <label className="est-field"><LuSearch aria-hidden="true"/><input aria-label="دوّر على العطل" value={q} onChange={e => setQ(e.target.value)} placeholder={`دوّر في ${ISSUES.length} عطل، مثال: خطوط`}/></label>
        {q.trim() && !hits.length && <p className="est-note">مش لاقيه؟ اختار أقرب تصنيف من تحت.</p>}
        {hits.length > 0 && <div className="est-issues">{hits.map(x => <button type="button" key={x.slug + x.name} aria-pressed={issue === x.name} onClick={() => { setFault(x.slug); setIssue(x.name); setSoft(diagOf(x.slug)?.group === 'sw'); }}>{x.name}</button>)}</div>}
        <div className="seg est-seg">{['هاردوير', 'سوفتوير'].map((l, i) => <button type="button" key={l} aria-pressed={soft === !!i} className={soft === !!i ? 'on' : ''} onClick={() => setSoft(!!i)}>{l}</button>)}</div>
        <div className="est-list">{DIAGS.filter(d => (d.group === 'sw') === soft).map(d => { const Ic = ICONS[d.slug] ?? LuSettings2;
          return <button type="button" key={d.slug} aria-pressed={fault === d.slug} onClick={() => { setFault(d.slug); setIssue(''); setQ(''); }}><i><Ic aria-hidden="true"/></i><span>{d.label.replace('سوفتوير: ', '')}</span></button>; })}</div>
        <button type="submit" className="est-cta" disabled={!ready || busy}>{busy ? 'بنحسب…' : 'اعرف السعر'}</button></>}
    </form>}
  </section>;
}
