'use client';
import { useEffect, useRef, useState } from 'react';
import { LuBatteryMedium, LuCamera, LuChevronLeft, LuChevronRight, LuMic, LuPalette, LuPointer, LuSmartphoneNfc, LuVolume2 } from 'react-icons/lu';
import { wa } from '@/lib/db';
import { useShop } from '@/lib/shop';

const COLORS = ['#f00', '#0f0', '#00f', '#fff', '#000'];
const TESTS = [
  ['screen', 'ألوان الشاشة', 'بقع أو خطوط أو نقط ميتة', LuPalette, 'دوس على الشاشة عشان تغير اللون، ودوّر على أي نقطة أو خط.'],
  ['touch', 'اللمس', 'أماكن مش بتحس', LuPointer, 'مرر صباعك على كل المربعات لحد ما تتلون كلها.'],
  ['sound', 'السماعات', 'يمين وشمال', LuVolume2, 'علّي الصوت وجرّب كل ناحية.'],
  ['mic', 'المايك', 'بيسمعك ولا لأ', LuMic, 'اتكلم والمفروض الشريط يتحرك.'],
  ['camera', 'الكاميرا', 'أمامية وخلفية', LuCamera, 'بص على الصورة: واضحة ومن غير بقع؟'],
  ['buzz', 'الهزاز', 'بيهز كويس', LuSmartphoneNfc, 'المفروض الموبايل يهز مرتين.'],
  ['battery', 'البطارية', 'نسبة الشحن', LuBatteryMedium, 'وصّل الشاحن وشوف لو الحالة بتتغير.'],
] as const;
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
  const [tab, setTab] = useState(0), [open, setOpen] = useState<number | null>(null), [result, setResult] = useState<Record<string, boolean>>({});
  const [full, setFull] = useState<'screen' | 'touch' | null>(null), [color, setColor] = useState(0), [touch, setTouch] = useState<Set<number>>(new Set());
  const [note, setNote] = useState(''), [level, setLevel] = useState(0), [cam, setCam] = useState<MediaStream | null>(null), [imei, setImei] = useState(''), [q, setQ] = useState('');
  const video = useRef<HTMLVideoElement>(null), screen = useRef<HTMLDialogElement>(null), stop = useRef<() => void>(() => {}), run = useRef(0);
  useEffect(() => () => { run.current++; stop.current(); }, []);
  useEffect(() => { if (video.current) video.current.srcObject = cam; }, [cam]);
  // a modal dialog sits in the top layer, so it covers the whole screen even from inside the sheet
  useEffect(() => { const d = screen.current; if (!full || !d) return; d.showModal(); d.requestFullscreen?.().catch(() => {}); }, [full]);
  const exit = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); setFull(null); };
  const reset = () => { run.current++; stop.current(); stop.current = () => {}; setCam(null); setLevel(0); setNote(''); };
  const show = (i: number | null) => { reset(); setOpen(i); };

  const media = async (kind: 'user' | 'environment' | 'mic') => {
    reset(); const mine = run.current;
    try {
      const s = await navigator.mediaDevices.getUserMedia(kind === 'mic' ? { audio: true } : { video: { facingMode: kind } });
      // the test may have been left while the browser was asking for permission
      if (mine !== run.current) return s.getTracks().forEach(x => x.stop());
      let raf = 0; const ctx = kind === 'mic' ? new AudioContext() : null;
      stop.current = () => { cancelAnimationFrame(raf); ctx?.close(); s.getTracks().forEach(x => x.stop()); };
      if (!ctx) return setCam(s);
      const an = ctx.createAnalyser(), data = new Uint8Array(an.fftSize); ctx.createMediaStreamSource(s).connect(an);
      const tick = () => { an.getByteTimeDomainData(data); setLevel(Math.min(100, Math.max(...Array.from(data, v => Math.abs(v - 128))) * 1.5)); raf = requestAnimationFrame(tick); }; tick();
    } catch { setNote('اسمح للموقع يستخدم المايك أو الكاميرا من إعدادات المتصفح.'); }
  };
  const beep = (pan: number) => { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), p = c.createStereoPanner();
    o.frequency.value = 660; g.gain.value = 0.15; p.pan.value = pan; o.connect(g).connect(p).connect(c.destination); o.start(); o.stop(c.currentTime + 0.8); o.onended = () => c.close(); };
  const battery = async () => { const n = navigator as any; if (!n.getBattery) return setNote('المتصفح ده مش بيسمح بقراءة البطارية.');
    const b = await n.getBattery(); setNote(`الشحن ${Math.round(b.level * 100)}%، ${b.charging ? 'بيشحن دلوقتي' : 'مش على الشاحن'}.`); };
  const paint = (e: React.PointerEvent) => { const i = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.dataset.i; if (i) setTouch(t => new Set(t).add(+i)); };

  const done = Object.keys(result).length, good = Object.values(result).filter(Boolean).length;
  const report = 'فحصت موبايلي من الموقع:\n' + TESTS.filter(x => x[0] in result).map(x => `${x[1]}: ${result[x[0]] ? 'سليم' : 'فيه مشكلة'}`).join('\n');
  const found = FAQ.filter(([a, b]) => (a + b).includes(q.trim()));
  const answer = (ok: boolean) => { setResult({ ...result, [TESTS[open!][0]]: ok }); show(null); };
  const test = open === null ? null : TESTS[open], Icon = test?.[3];

  return <>
    <div className="seg3" role="tablist">{['الاختبارات', 'رقم IMEI', 'أسئلة شائعة'].map((n, i) => <button type="button" role="tab" key={n} aria-selected={tab === i} onClick={() => { setTab(i); show(null); }}>{n}</button>)}</div>
    {tab === 0 && !test && <>
      <div className="ck-top"><div className="ck-ring" style={{ '--p': done / TESTS.length * 100 } as React.CSSProperties}><b>{done}/{TESTS.length}</b></div>
        <div><h3>{!done ? 'ابدأ الفحص' : good === done ? 'كله تمام لحد دلوقتي' : `${done - good} محتاج كشف`}</h3><p>اختار اختبار من القايمة.</p></div></div>
      <ul className="ck-list">{TESTS.map(([k, name, hint, I], i) => <li key={k}><button type="button" onClick={() => show(i)}><I aria-hidden="true"/><span><b>{name}</b><small>{hint}</small></span>
        {k in result ? <em className={result[k] ? 'ok' : 'bad'}>{result[k] ? 'سليم' : 'مشكلة'}</em> : <LuChevronLeft aria-hidden="true"/>}</button></li>)}</ul>
      {done > 0 && <a className="wg-go" href={wa(shop.whatsapp, report)} target="_blank" rel="noreferrer">ابعت التقرير على واتساب</a>}</>}
    {tab === 0 && test && <div className="ck-test">
      <button type="button" className="wg-back" onClick={() => show(null)}><LuChevronRight aria-hidden="true"/>كل الاختبارات</button>
      {Icon && <Icon className="ck-icon" aria-hidden="true"/>}<h3>{test[1]}</h3><p>{test[4]}</p>
      <div className="ck-act">
        {test[0] === 'screen' && <button type="button" className="wg-soft" onClick={() => { setColor(0); setFull('screen'); }}>ابدأ على الشاشة كلها</button>}
        {test[0] === 'touch' && <button type="button" className="wg-soft" onClick={() => { setTouch(new Set()); setFull('touch'); }}>ابدأ على الشاشة كلها</button>}
        {test[0] === 'sound' && <><button type="button" className="wg-soft" onClick={() => beep(1)}>يمين</button><button type="button" className="wg-soft" onClick={() => beep(-1)}>شمال</button></>}
        {test[0] === 'mic' && <button type="button" className="wg-soft" onClick={() => media('mic')}>شغّل المايك</button>}
        {test[0] === 'camera' && <><button type="button" className="wg-soft" onClick={() => media('user')}>أمامية</button><button type="button" className="wg-soft" onClick={() => media('environment')}>خلفية</button></>}
        {test[0] === 'buzz' && <button type="button" className="wg-soft" onClick={() => setNote(navigator.vibrate?.([200, 100, 200]) ? '' : 'المتصفح ده مش بيدعم الهزاز (زي الآيفون).')}>هزّ الموبايل</button>}
        {test[0] === 'battery' && <button type="button" className="wg-soft" onClick={battery}>اقرأ البطارية</button>}
      </div>
      {test[0] === 'mic' && <div className="ck-mic"><i style={{ width: level + '%' }}/></div>}
      {cam && <video className="ck-cam" ref={video} autoPlay playsInline muted/>}
      <p aria-live="polite">{note}</p>
      <div className="ck-answer"><button type="button" className="ok" onClick={() => answer(true)}>شغال سليم</button><button type="button" className="bad" onClick={() => answer(false)}>فيه مشكلة</button></div></div>}
    {tab === 1 && <div className="wg-card"><p>اطلب ‎*#06#‎ واكتب الـ 15 رقم. الرقم مش بيتبعت لأي حد.</p>
      <input inputMode="numeric" dir="ltr" maxLength={15} value={imei} aria-label="رقم IMEI" onChange={e => setImei(e.target.value.replace(/\D/g, ''))}/>
      <p role="status">{imei.length < 15 ? `${imei.length} من 15` : luhn(imei) ? 'صيغة الرقم سليمة. ده مش معناه إن الجهاز أصلي أو مش مسروق.' : 'الرقم فيه غلطة، راجعه تاني.'}</p></div>}
    {tab === 2 && <div className="wg-card"><input value={q} onChange={e => setQ(e.target.value)} placeholder="دوّر، مثال: شحن" aria-label="دوّر في الأسئلة"/>
      {found.map(([a, b]) => <details key={a}><summary>{a}</summary><p>{b}</p></details>)}{!found.length && <p>ملقيناش حاجة، جرّب كلمة تانية.</p>}</div>}
    {full && <dialog ref={screen} className="scr" onClose={e => { e.stopPropagation(); exit(); }}>
      {full === 'screen' ? <button type="button" aria-label="اللون اللي بعده" style={{ background: COLORS[color] }} onClick={() => color + 1 < COLORS.length ? setColor(color + 1) : exit()}/> :
        <div className="scr-grid" onPointerDown={e => { (e.target as Element).releasePointerCapture?.(e.pointerId); paint(e); }} onPointerMove={paint}>
          {Array.from({ length: 112 }, (_, i) => <i key={i} data-i={i} className={touch.has(i) ? 'on' : ''}/>)}<button type="button" onClick={exit}>خلصت {touch.size}/112</button></div>}
    </dialog>}
  </>;
}
