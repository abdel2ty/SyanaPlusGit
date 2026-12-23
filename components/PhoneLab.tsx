'use client';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuX, LuRotateCw, LuRefreshCw, LuPlay, LuPause, LuEye, LuEyeOff, LuHand, LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { PhoneScene, hasWebGL, FIRST_EXPLODE } from './phone3d/scene';
import { PARTS, LAYERS } from './phone3d/model';
import { INFO } from './phone3d/info';
import { DEEP } from './phone3d/deep';
import { partMsg } from '@/lib/msgs';
import type { Diag } from '@/lib/diagnosis';
import FaultBody from './FaultBody';
import { LuTriangleAlert } from 'react-icons/lu';

const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
type Ask = (text: string) => string;

// The card on the page: a blue repair mat in 3D with a phone lying on it, drawn in white lines. Tap it to open the widget.
// `fault`: the diagnosed fault of the visitor's device. Its part is painted red on the card, and the widget opens on it.
export default function PhoneLab({ ask, device, fallback, fault }: { ask: Ask; device: string; fallback: React.ReactNode; fault?: Diag | null }) {
  const [ok, setOk] = useState(true), [open, setOpen] = useState(false), [origin, setOrigin] = useState({ x: '50%', y: '50%' });
  const cvs = useRef<HTMLCanvasElement>(null), box = useRef<HTMLButtonElement>(null), sc = useRef<PhoneScene | null>(null), openRef = useRef(false), seen = useRef(true);
  openRef.current = open;
  const faultPart = useRef<string | null>(null); faultPart.current = fault?.part ?? null;
  useEffect(() => { sc.current?.setAlert(fault?.part ?? null); }, [fault?.part]);

  useEffect(() => {
    const c = cvs.current; if (!c) return;
    let off: (() => void) | undefined;
    // Building the 3D scene is heavy: wait until the tab bar has finished moving.
    const wait = setTimeout(() => {
    let s: PhoneScene;
    try { if (!hasWebGL()) throw new Error('no webgl'); s = new PhoneScene(c, { mode: 'mat', reduced: reducedMotion() }); } catch { setOk(false); return; }
    sc.current = s; s.resize(); s.setAlert(faultPart.current);
    const run = () => { if (seen.current && !openRef.current && !document.hidden) s.start(); else s.stop(); };
    const ro = new ResizeObserver(() => { if (c.clientWidth) s.resize(); }); ro.observe(c);
    const io = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; run(); }, { threshold: 0.05 }); io.observe(c);
    document.addEventListener('visibilitychange', run); run();
    off = () => { ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', run); s.dispose(); sc.current = null; };
    }, 400);
    return () => { clearTimeout(wait); off?.(); };
  }, []);
  // The card sits still while the widget covers it.
  useEffect(() => { const s = sc.current; if (!s) return; if (open) s.stop(); else if (seen.current) s.start(); }, [open]);

  if (!ok) return <>{fallback}</>;
  const openLab = () => { const r = box.current?.getBoundingClientRect(); if (r) setOrigin({ x: r.left + r.width / 2 + 'px', y: r.top + r.height / 2 + 'px' }); setOpen(true); };
  return <>
    <button ref={box} type="button" className="pl-card" onClick={openLab} aria-label="افتح الموبايل ثري دي وشوف كل جزء جواه">
      <canvas ref={cvs} className="pl-canvas" aria-hidden="true" />
      
      {fault && <span className="pl-fchip"><i aria-hidden="true" />العطل: {fault.title}</span>}
      <span className="pl-hint"><LuHand aria-hidden="true" />{fault ? 'دوس وشوف العطل' : 'دوس على الموبايل وشوف جواه'}</span>
    </button>
    {open && createPortal(<Widget ask={ask} device={device} origin={origin} fault={fault ?? undefined} onClose={() => setOpen(false)} />, document.body)}
  </>;
}

// The widget: the phone stands up from the mat, then it can be turned 360 degrees, pulled apart and explored part by part.
// With `fault`, that part is drawn in red from the start and its panel explains the fault instead of the usual part text.
export function Widget({ ask, device, origin, onClose, fault }: { ask: Ask; device: string; origin: { x: string; y: string }; onClose: () => void; fault?: Diag }) {
  const cvs = useRef<HTMLCanvasElement>(null), sc = useRef<PhoneScene | null>(null), dots = useRef<Record<string, HTMLButtonElement | null>>({}), pt = useRef({ x: 0, y: 0, show: false });
  const [sel, setSel] = useState<string | null>(fault?.part ?? null), [ex, setEx] = useState(FIRST_EXPLODE), [layers, setLayers] = useState([true, true, true, true, true]);
  const [auto, setAuto] = useState(false), [tip, setTip] = useState(true), [out, setOut] = useState(false), [closing, setClosing] = useState(false);
  const choose = useRef<(id: string | null) => void>(() => {}); choose.current = id => setSel(id);

  useEffect(() => {
    const c = cvs.current; if (!c) return;
    const s = new PhoneScene(c, {
      mode: 'stand', reduced: reducedMotion(), onSelect: id => choose.current(id), onAuto: on => { setAuto(on); if (!on) setTip(false); },
      onClosed: () => { setOut(true); setTimeout(onClose, 380); },
      onFrame: () => { for (const p of PARTS) { const el = dots.current[p.id]; if (!el) continue; s.project(p.id, pt.current); const o = pt.current;
        el.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px)`; el.style.opacity = o.show ? '1' : '0'; el.style.pointerEvents = o.show ? 'auto' : 'none'; } },
    });
    sc.current = s; s.resize(); s.start(); if (fault) s.setAlert(fault.part);
    const ro = new ResizeObserver(() => s.resize()); ro.observe(c);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', key); const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', key); document.body.style.overflow = prev; ro.disconnect(); s.dispose(); sc.current = null; };
  }, []);

  useEffect(() => {
    sc.current?.select(sel);
    // Inside parts are hidden while the phone is closed, so open it a bit when one of them is picked.
    if (sel) { const l = PARTS.find(p => p.id === sel)!.layer; if (l >= 1 && l <= 3 && ex < 0.3) setEx(0.7); }
  }, [sel]);
  useEffect(() => { sc.current?.setExplode(ex); }, [ex]);

  const close = () => { if (closing) return; setClosing(true); sc.current ? sc.current.close() : onClose(); };
  const toggleLayer = (i: number) => setLayers(l => { const n = l.slice(); n[i] = !n[i]; sc.current?.setLayer(i, n[i]); return n; });
  const part = PARTS.find(p => p.id === sel), info = sel ? INFO[sel] : null, idx = PARTS.findIndex(p => p.id === sel);

  return <div className={'pl-modal' + (out ? ' out' : '') + (closing ? ' closing' : '')} style={{ ['--ox' as any]: origin.x, ['--oy' as any]: origin.y }} role="dialog" aria-modal="true" aria-label="الموبايل من جوه">
    <div className="pl-stage">
      <canvas ref={cvs} className="pl-canvas" aria-label="موبايل ثري دي، لُفّه بصباعك" />
      <div className="pl-dots">{PARTS.map(p => <button key={p.id} type="button" ref={el => { dots.current[p.id] = el; }} className={'pl-dot' + (sel === p.id ? ' on' : '') + (fault?.part === p.id ? ' alert' : '')} aria-label={p.name} aria-pressed={sel === p.id}
        onClick={() => setSel(sel === p.id ? null : p.id)}>{sel === p.id && <span className="pl-dl">{p.name}</span>}</button>)}</div>
      <div className="pl-top"><button type="button" className="pl-x" onClick={close} aria-label="إغلاق"><LuX aria-hidden="true" /></button><b>{fault ? 'العطل في جهازك' : 'الموبايل من جوه'}</b><span style={{ width: 40 }}/></div>
      <div className="pl-tools">
        <button type="button" className="pl-x" onClick={() => { sc.current?.goHome(); setSel(null); }} aria-label="ارجع للمنظر الأول" title="ارجع للمنظر الأول"><LuRefreshCw aria-hidden="true" /></button>
        <button type="button" className="pl-x" onClick={() => { sc.current?.setAuto(!auto); setAuto(!auto); }} aria-label={auto ? 'وقّف الدوران' : 'لفّه لوحده'} aria-pressed={auto} title={auto ? 'وقّف الدوران' : 'لفّه لوحده'}>{auto ? <LuPause aria-hidden="true" /> : <LuRotateCw aria-hidden="true" />}</button>
      </div>
      {tip && <p className="pl-tip">لُفّه بصباعك. قرّب بإصبعين. دوس على أي نقطة بيضا.</p>}
    </div>

    <div className={'pl-panel' + (part ? ' focus' : '')}>
      {part && info ? <>
        <div className="pl-nav">
          <button type="button" className="pl-back" onClick={() => setSel(null)}><LuChevronRight aria-hidden="true" />كل الأجزاء</button>
          <span className="grow" /><small>{idx + 1} من {PARTS.length}</small>
          <button type="button" className="pl-step" onClick={() => setSel(PARTS[(idx + PARTS.length - 1) % PARTS.length].id)} aria-label="الجزء اللي قبله"><LuChevronRight aria-hidden="true" /></button>
          <button type="button" className="pl-step" onClick={() => setSel(PARTS[(idx + 1) % PARTS.length].id)} aria-label="الجزء اللي بعده"><LuChevronLeft aria-hidden="true" /></button>
        </div>
        {fault && sel === fault.part ? <FaultBody key={sel} d={fault} ask={ask} device={device} /> :
        <div key={sel} className="pl-card2 pl-scroll" aria-live="polite">
          <h3>{part.name}</h3><p>{info.what}</p>
          {DEEP[sel!] && <><h4>بتشتغل إزاي؟</h4><p>{DEEP[sel!][0]}</p><h4>امتى تقلق؟</h4><p>{DEEP[sel!][1]}</p><h4>بنفحصه إزاي؟</h4><p>{DEEP[sel!][2]}</p><h4>حافظ عليه</h4><p>{DEEP[sel!][3]}</p></>}
          <h4>أعطال شائعة</h4><p>{info.faults}</p>
          <h4>هنعمل إيه في الورشة؟</h4><ol>{info.how.map(x => <li key={x}>{x}</li>)}</ol>
          <h4>نصيحة</h4><p>{info.tip}</p>
          <div className="pl-acts"><a className="pl-ask" href={ask(partMsg(part.name, device))} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true" />اسأل عن {part.name}</a>
            {info.fault && <Link className="pl-more" href={'/fault/' + info.fault}>شوف العطل بالتفصيل<LuChevronLeft aria-hidden="true" /></Link>}</div>
        </div>}
      </> : <>
        {fault && <button type="button" className="pl-alert" onClick={() => setSel(fault.part)}><LuTriangleAlert aria-hidden="true" /><span><small>العطل في جهازك</small><b>{fault.title}</b></span><LuChevronLeft aria-hidden="true" /></button>}
        <label className="pl-row"><span>فكّ الجهاز</span>
          <input type="range" min="0" max="1" step="0.01" value={ex} onChange={e => setEx(Number(e.target.value))} aria-label="فكّ الجهاز" />
          <small>{ex < 0.05 ? 'مركّب' : ex > 0.95 ? 'مفكوك' : Math.round(ex * 100) + '٪'}</small></label>
        <div className="pl-chips" role="group" aria-label="طبقات الجهاز">{LAYERS.map((n, i) => <button key={n} type="button" className="pl-chip pl-lay" aria-pressed={layers[i]} onClick={() => toggleLayer(i)}>
          {layers[i] ? <LuEye aria-hidden="true" /> : <LuEyeOff aria-hidden="true" />}{n}</button>)}</div>
        <div className="pl-chips pl-parts" role="group" aria-label="أجزاء الجهاز">{PARTS.map(p => <button key={p.id} type="button" className="pl-chip" aria-pressed={false} onClick={() => setSel(p.id)}>{p.name}</button>)}</div>
        <div className="pl-card2 pl-help"><h3>إزاي تستخدمه؟</h3>
          <ul><li>لُفّ الموبايل بصباعك 360 درجة وشوفه من كل ناحية.</li><li>اسحب شريط «فكّ الجهاز» عشان الطبقات تتفرد.</li><li>دوس على أي نقطة بيضا أو على اسم جزء عشان تعرف بيعمل إيه.</li></ul></div>
      </>}
    </div>
  </div>;
}
