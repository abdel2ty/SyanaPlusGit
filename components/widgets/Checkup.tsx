'use client';
import { useEffect, useRef, useState } from 'react';
import { wa } from '@/lib/db';
import { useShop } from '@/lib/shop';

const COLORS = ['#f00', '#0f0', '#00f', '#fff', '#000'];
const CHECKS = ['الشاشة (الألوان)', 'اللمس', 'السماعة', 'الهزاز', 'المايك', 'الكاميرا'];
const FAQ: [string, string][] = [
  ['الموبايل وقع في المية، أعمل إيه؟', 'اقفله فورًا ومتشحنوش، ومتحطوش على حرارة. وديه للصيانة في أسرع وقت.'],
  ['البطارية بتخلص بسرعة', 'شوف أكتر التطبيقات استهلاكًا من الإعدادات. لو البطارية منفوخة أو الموبايل بيسخن جامد، بطّل تستخدمه واعرضه على فني.'],
  ['مش بيشحن', 'جرّب شاحن وكابل تانيين، وبص على فتحة الشحن لو فيها تراب. متدخلش حاجة معدن جواها.'],
  ['قبل ما أسلم الموبايل للصيانة', 'خد نسخة احتياطية من صورك وأرقامك، وشيل الخط والميموري.'],
  ['الموبايل بطيء', 'فضّي مساحة، وامسح التطبيقات اللي مش بتستخدمها، وحدّث النظام، وأعد التشغيل.'],
];
// IMEI check digit (Luhn)
const luhn = (s: string) => [...s].reverse().reduce((t, c, i) => { const n = +c * (i % 2 ? 2 : 1); return t + (n > 9 ? n - 9 : n); }, 0) % 10 === 0;

export default function Checkup() {
  const shop = useShop();
  const [color, setColor] = useState<number | null>(null), [touch, setTouch] = useState<Set<number> | null>(null);
  const [result, setResult] = useState<Record<string, boolean>>({}), [imei, setImei] = useState(''), [q, setQ] = useState('');
  const [info, setInfo] = useState(''), [note, setNote] = useState('');

  const [cam, setCam] = useState<MediaStream | null>(null), [level, setLevel] = useState(0), video = useRef<HTMLVideoElement>(null), stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  useEffect(() => { if (video.current) video.current.srcObject = cam; }, [cam]);
  const media = async (kind: 'user' | 'environment' | 'mic') => {
    stop.current(); setCam(null); setLevel(0); setNote('');
    try {
      const s = await navigator.mediaDevices.getUserMedia(kind === 'mic' ? { audio: true } : { video: { facingMode: kind } });
      let raf = 0, ctx: AudioContext | null = null;
      stop.current = () => { cancelAnimationFrame(raf); ctx?.close(); ctx = null; s.getTracks().forEach(x => x.stop()); stop.current = () => {}; };
      if (kind !== 'mic') return setCam(s);
      ctx = new AudioContext(); const an = ctx.createAnalyser(), data = new Uint8Array(an.fftSize); ctx.createMediaStreamSource(s).connect(an);
      const tick = () => { an.getByteTimeDomainData(data); setLevel(Math.min(100, Math.max(...data.map(v => Math.abs(v - 128))))); raf = requestAnimationFrame(tick); }; tick();
    } catch { setNote('مقدرناش نفتح المايك أو الكاميرا. اسمح للموقع من إعدادات المتصفح.'); }
  };

  const beep = (pan: number) => { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner();
    o.frequency.value = 660; g.gain.value = 0.15; p.pan.value = pan; o.connect(g).connect(p).connect(c.destination); o.start(); o.stop(c.currentTime + 0.8); o.onended = () => c.close(); };
  const buzz = () => setNote(navigator.vibrate?.([200, 100, 200]) ? '' : 'المتصفح ده مش بيدعم تجربة الهزاز (زي الآيفون).');
  const paint = (e: React.PointerEvent) => { const i = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.dataset.i; if (i) setTouch(t => t && new Set(t).add(+i)); };
  const battery = async () => { const n = navigator as any;
    if (!n.getBattery) return setInfo('المتصفح ده مش بيسمح بقراءة البطارية.');
    const b = await n.getBattery(); setInfo(`الشحن ${Math.round(b.level * 100)}%، ${b.charging ? 'بيشحن دلوقتي' : 'مش على الشاحن'}.`); };

  const done = Object.keys(result).length;
  const report = 'فحصت موبايلي من الموقع:\n' + Object.entries(result).map(([k, v]) => `${k}: ${v ? 'سليم' : 'فيه مشكلة'}`).join('\n');
  const found = FAQ.filter(([a, b]) => (a + b).includes(q.trim()));

  const good = Object.values(result).filter(Boolean).length, score = done ? Math.round(good / done * 100) : 0;
  return <>
    <div className="ck-hero"><div className="ck-ring" style={{ '--p': score } as React.CSSProperties}><b>{done ? score + '%' : '؟'}</b></div>
      <div><h3>صحة موبايلك</h3><p>{done ? `فحصت ${done} من ${CHECKS.length}` : 'جرّب كل اختبار وقيّم النتيجة'}</p></div></div>
    <section><h2>جرّب بنفسك</h2><div className="row">
      <button className="t-btn" onClick={() => setColor(0)}>ألوان الشاشة</button>
      <button className="t-btn" onClick={() => setTouch(new Set())}>اللمس</button>
      <button className="t-btn" onClick={() => beep(-1)}>صوت شمال</button>
      <button className="t-btn" onClick={() => beep(1)}>صوت يمين</button>
      <button className="t-btn" onClick={buzz}>الهزاز</button>
      <button className="t-btn" onClick={battery}>البطارية</button>
      <button className="t-btn" onClick={() => media('mic')}>المايك</button>
      <button className="t-btn" onClick={() => media('user')}>كاميرا أمامية</button>
      <button className="t-btn" onClick={() => media('environment')}>كاميرا خلفية</button>
    </div><p aria-live="polite">{note} {info}</p>{level > 0 && <meter className="ck-mic" min={0} max={100} value={level} aria-label="مستوى الصوت"/>}{cam && <video className="ck-cam" ref={video} autoPlay playsInline muted/>}</section>

    <section><h2>تقرير الفحص</h2>
      {CHECKS.map(c => <div className="row" key={c} style={{ alignItems: 'center', marginBottom: 8 }}><span style={{ flex: 1 }}>{c}</span>
        {[true, false].map(v => <button key={String(v)} className="t-btn" aria-pressed={result[c] === v} onClick={() => setResult({ ...result, [c]: v })}>{v ? 'سليم' : 'فيه مشكلة'}</button>)}</div>)}
      {done > 0 && <a className="t-btn" href={wa(shop.whatsapp, report)} target="_blank" rel="noreferrer">ابعت التقرير للمحل على واتساب</a>}</section>

    <section><h2>راجع رقم IMEI</h2><p>اطلب ‎*#06#‎ واكتب الـ 15 رقم. الرقم مش بيتبعت لأي حد.</p>
      <input inputMode="numeric" dir="ltr" maxLength={15} value={imei} aria-label="رقم IMEI" onChange={e => setImei(e.target.value.replace(/\D/g, ''))}/>
      {imei.length === 15 && <p role="status">{luhn(imei) ? 'صيغة الرقم سليمة (ده مش معناه إن الجهاز أصلي أو مش مسروق).' : 'الرقم فيه غلطة، راجعه تاني.'}</p>}</section>

    <section><h2>أسئلة بتتكرر</h2>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="دوّر، مثال: شحن" aria-label="دوّر في الأسئلة"/>
      {found.map(([a, b]) => <details key={a}><summary style={{ padding: '10px 0' }}>{a}</summary><p>{b}</p></details>)}
      {!found.length && <p>ملقيناش حاجة، جرّب كلمة تانية.</p>}</section>

    {color !== null && <button className="t-full" aria-label="اللون اللي بعده" style={{ background: COLORS[color], border: 0 }} onClick={() => setColor(color + 1 < COLORS.length ? color + 1 : null)}/>}
    {touch && <div className="t-full t-grid" onPointerDown={e => { e.currentTarget.releasePointerCapture?.(e.pointerId); paint(e); }} onPointerMove={paint}>
      {Array.from({ length: 112 }, (_, i) => <i key={i} data-i={i} className={touch.has(i) ? 'on' : ''}/>)}
      <button className="t-btn" style={{ background: '#fff', justifyContent: 'center' }} onClick={() => setTouch(null)}>خلصت ({touch.size}/112)</button></div>}
  </>;
}
