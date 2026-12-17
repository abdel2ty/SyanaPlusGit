'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LuImageOff, LuChevronRight, LuChevronLeft, LuCircleCheck, LuCalendarDays } from 'react-icons/lu';
import { db, when } from '@/lib/db';
import { cld, cldSet } from '@/lib/cloud';
import { Loader } from './ui';

const steps = (w?: string | null) => (w || '').split(/[،,+\n/]+/).map(s => s.trim()).filter(Boolean);
const PER = 15;   // 3 squares a row, 5 rows a page
const day = (d: string) => when(d).split('،')[0];

// "قبل وبعد": real jobs from the shop. The sliding beam reveals the repaired device over the photo of how it arrived.
// dir: which way the beam starts its demo once the card comes into view (1 left to right, -1 right to left); cards alternate.
// The demo sweeps across and back twice, then rests in the middle where the handle invites a drag. Change REST to end elsewhere.
const REST = 50, LEG = 850, GAP = 120;
export function Compare({ before, after, device, fit = false, demo: play = false, dir = 1 }: { before: string; after: string; device: string; fit?: boolean; demo?: boolean; dir?: 1 | -1 }) {
  const box = useRef<HTMLDivElement>(null), timers = useRef<any[]>([]), [p, setP] = useState(dir > 0 ? 0 : 100), [anim, setAnim] = useState(false), [bad, setBad] = useState(false), [near, setNear] = useState(false);
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; setAnim(false); };
  useEffect(() => {
    const el = box.current; if (!el) return;
    // In the full-screen view the photos are the whole point: no lazy loading, no demo.
    if ((fit && !play) || !('IntersectionObserver' in window)) { setNear(true); setP(REST); return; }
    // Photos are only requested when the card is about to be seen, not when the whole page renders.
    const load = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); load.disconnect(); } }, { rootMargin: '300px 0px' });
    const demo = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; demo.disconnect();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setP(REST); return; }
      const far = dir > 0 ? 92 : 8, back = dir > 0 ? 8 : 92, steps = [far, back, far, back, REST];
      setAnim(true);
      steps.forEach((v, i) => timers.current.push(setTimeout(() => setP(v), 350 + i * (LEG + GAP))));
      timers.current.push(setTimeout(() => setAnim(false), 350 + steps.length * (LEG + GAP)));
    }, { threshold: 0.6 });
    load.observe(el); demo.observe(el);
    return () => { load.disconnect(); demo.disconnect(); timers.current.forEach(clearTimeout); };
  }, []);
  const move = (x: number) => { const r = box.current!.getBoundingClientRect(); setP(Math.min(100, Math.max(0, ((x - r.left) / r.width) * 100))); };
  if (bad) return <div className="ba-img ba-bad"><LuImageOff aria-hidden="true" />الصورة مش بتفتح</div>;
  const sizes = fit ? '100vw' : '(min-width:700px) 340px, 100vw', w = fit ? 1200 : 720;
  const img = (src: string, alt: string, cls?: string) => <img className={cls} src={cld(src, w)} srcSet={cldSet(src, fit ? [720, 1200] : [480, 720, 960])} sizes={sizes} alt={alt} decoding="async" draggable={false} onError={e => { const el = e.currentTarget;
    // If the resized copy is refused, try the original link once before giving up.
    if (el.dataset.raw) return setBad(true); el.dataset.raw = '1'; el.removeAttribute('srcset'); el.src = src; }} />;
  // Only the round handle moves the beam. Touching the photo or the line itself does nothing, so scrolling past a card never disturbs it.
  return <div ref={box} className={'ba-img' + (anim ? ' anim' : '') + (fit ? ' fit' : '')} style={{ ['--p' as any]: p + '%' }}>
    {near && <>{img(before, 'قبل: ' + device)}{img(after, 'بعد: ' + device, 'ba-top')}</>}
    <span className="ba-tag ba-a">بعد الصيانة</span><span className="ba-tag ba-b">زي ما استلمناه</span>
    <i className="ba-line">
      <b role="slider" tabIndex={0} aria-label={'قبل وبعد: ' + device} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p)}
        onPointerDown={e => { e.stopPropagation(); stop(); e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e.clientX); }}
        onKeyDown={e => { if (e.key === 'ArrowLeft') { e.preventDefault(); stop(); setP(v => Math.min(100, v + 5)); } if (e.key === 'ArrowRight') { e.preventDefault(); stop(); setP(v => Math.max(0, v - 5)); } }} />
    </i>
  </div>;
}

// Job details: a plain full-screen page (photo, facts, work done) with previous / next at the bottom.
function Viewer({ rows, start, onClose }: { rows: any[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start), r = rows[i], todo = steps(r.work), body = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null), closing = useRef(false);
  // The clip that matches this job's square in the grid (or a small centred one if it sits on another page).
  const tile = () => { const b = document.querySelector(`[data-job="${rows[i].id}"]`)?.getBoundingClientRect();
    return b ? `inset(${b.top}px ${innerWidth - b.right}px ${innerHeight - b.bottom}px ${b.left}px round 12px)` : 'inset(30% 30% 30% 30% round 24px)'; };
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const timing = { duration: 420, easing: 'cubic-bezier(.32,.72,0,1)' };
  useLayoutEffect(() => { if (!still()) box.current?.animate([{ clipPath: tile(), opacity: .4 }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }], timing); }, []);
  const close = () => { if (closing.current) return; closing.current = true;
    if (still() || !box.current) return onClose();
    box.current.animate([{ clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }, { clipPath: tile(), opacity: 0 }], { ...timing, duration: 320, fill: 'forwards' }).onfinish = onClose; };
  const go = (d: number) => { setI(v => (v + d + rows.length) % rows.length); body.current?.scrollTo(0, 0); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', key); const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', key); document.body.style.overflow = prev; };
  }, [i]);
  return createPortal(<div ref={box} className="wv" role="dialog" aria-modal="true" aria-label={'تفاصيل ' + r.device}>
    <header className="wv-bar"><button type="button" onClick={close} aria-label="رجوع"><LuChevronRight aria-hidden="true" /></button><b>تفاصيل الصيانة</b><small>{i + 1} من {rows.length}</small></header>
    <div className="wv-body" ref={body}><div key={r.id} className="wv-in">
      <Compare key={r.id} before={r.before_url} after={r.after_url} device={r.device} fit demo />
      <div className="wv-head"><h2><bdi>{r.device}</bdi></h2><p><LuCalendarDays aria-hidden="true" />اتسلّم {day(r.done_at)}</p></div>
      {r.details && <section><h3>عن الحالة</h3><p className="ba-details">{r.details}</p></section>}
      <section><h3>اللي اتعمل</h3>
        {todo.length ? <ul>{todo.map(t => <li key={t}><LuCircleCheck aria-hidden="true" />{t}</li>)}</ul> : <p>صيانة وفحص كامل قبل التسليم.</p>}</section>
    </div></div>
    {rows.length > 1 && <footer className="wv-foot">
      <button type="button" onClick={() => go(-1)}><LuChevronRight aria-hidden="true" />السابق</button>
      <button type="button" onClick={() => go(1)}>التالي<LuChevronLeft aria-hidden="true" /></button></footer>}
  </div>, document.body);
}

export default function Gallery({ active }: { active: boolean }) {
  const [rows, setRows] = useState<any[] | null>(null), [failed, setFailed] = useState(false);
  const [view, setView] = useState<number | null>(null), [page, setPage] = useState(0), top = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Show the last copy straight away, then refresh it in the background: the tab opens instantly on a repeat visit.
    let cached = false;
    try { const old = localStorage.getItem('gallery'); if (old) { setRows(JSON.parse(old)); cached = true; } } catch {}
    db.rpc('public_gallery').then(({ data, error }) => {
      if (!error) { setRows(data || []); try { localStorage.setItem('gallery', JSON.stringify(data || [])); } catch {} return; }
      if (!cached) setFailed(true); });
  }, []);
  const pages = Math.max(1, Math.ceil((rows?.length || 0) / PER)), at = Math.min(page, pages - 1);
  const goPage = (n: number) => { setPage(n); requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })); };
  if (!rows) return failed ? <p role="alert" className="fail">مقدرناش نحمّل الشغل، جرّب تاني بعد شوية.</p> : <Loader />;
  return <div className="ba works" ref={top}>
    <header className="wk-head"><h1>أعمالنا</h1><p>أجهزة صلّحناها. دوس على أي جهاز وشوف قبل وبعد.</p></header>
    {!rows.length && <p className="ba-empty">لسه مفيش شغل معروض. هنضيف هنا أول ما نخلّص.</p>}
    <div className="wk-grid">{rows.slice(at * PER, at * PER + PER).map((r, k) => <button key={r.id} type="button" className="wk-tile" data-job={r.id} style={{ ['--k' as any]: k }} onClick={() => setView(at * PER + k)} aria-label={'تفاصيل ' + r.device}>
      <span className="wk-split">{[r.after_url, r.before_url].map((src, n) => <img key={n} className={n ? 'wk-before' : 'wk-after'} src={cld(src, 300, true)} alt="" loading={k < 9 ? 'eager' : 'lazy'} decoding="async"
          onLoad={e => e.currentTarget.classList.add('ok')} onError={e => { const el = e.currentTarget; if (!el.dataset.raw) { el.dataset.raw = '1'; el.src = src; } }} />)}
        <i>بعد</i><i>قبل</i></span>
      <span className="wk-name"><bdi>{r.device}</bdi></span></button>)}</div>
    {pages > 1 && <div className="ba-pager" role="navigation" aria-label="صفحات قبل وبعد">
      <button type="button" className="pl-step" disabled={at === 0} onClick={() => goPage(at - 1)} aria-label="الصفحة اللي قبلها"><LuChevronRight aria-hidden="true" /></button>
      {Array.from({ length: pages }, (_, n) => <button key={n} type="button" className="ba-pg" aria-current={n === at ? 'page' : undefined} onClick={() => goPage(n)} aria-label={'صفحة ' + (n + 1)}>{n + 1}</button>)}
      <button type="button" className="pl-step" disabled={at === pages - 1} onClick={() => goPage(at + 1)} aria-label="الصفحة اللي بعدها"><LuChevronLeft aria-hidden="true" /></button></div>}
    {view !== null && <Viewer rows={rows} start={view} onClose={() => setView(null)} />}
  </div>;
}
