'use client';
import { useEffect, useRef, useState } from 'react';
import { LuVolume2, LuVolumeX, LuImageOff, LuImages, LuX, LuChevronRight, LuChevronLeft, LuMaximize2, LuCircleCheck, LuCalendarDays } from 'react-icons/lu';
import { db, when } from '@/lib/db';
import { cld } from '@/lib/cloud';
import { BEFORE_AFTER, getPref, setPref, unlock } from '@/lib/voice';
import { useVoice, Caption } from './useVoice';
import SoundBtn from './SoundBtn';
import { Loader, PageHero } from './ui';

const steps = (w?: string | null) => (w || '').split(/[،,+\n/]+/).map(s => s.trim()).filter(Boolean);
const PER = 20;   // a page holds a full block of rows at 2, 4 or 5 cards across
const SHOW = 3;   // checklist chips on a card; the full list is in the detail view
const day = (d: string) => when(d).split('،')[0];

// "قبل وبعد": real jobs from the shop. The sliding beam reveals the repaired device over the photo of how it arrived.
// dir: which way the beam sweeps by itself once the card comes into view (1 left to right, -1 right to left); cards alternate.
export function Compare({ before, after, device, fit = false, dir = 1 }: { before: string; after: string; device: string; fit?: boolean; dir?: 1 | -1 }) {
  const box = useRef<HTMLDivElement>(null), [p, setP] = useState(dir > 0 ? 0 : 100), [anim, setAnim] = useState(false), [bad, setBad] = useState(false);
  useEffect(() => {
    const el = box.current; if (!el) return; if (!('IntersectionObserver' in window)) { setP(50); return; }
    const timers: any[] = [];
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect(); setAnim(true);
      timers.push(setTimeout(() => setP(dir > 0 ? 92 : 8), 300)); timers.push(setTimeout(() => setAnim(false), 1800));
    }, { threshold: 0.6 });
    io.observe(el); return () => { io.disconnect(); timers.forEach(clearTimeout); };
  }, []);
  const move = (x: number) => { const r = box.current!.getBoundingClientRect(); setP(Math.min(100, Math.max(0, ((x - r.left) / r.width) * 100))); };
  if (bad) return <div className="ba-img ba-bad"><LuImageOff aria-hidden="true" />الصورة مش بتفتح</div>;
  // Only the round handle moves the beam. Touching the photo or the line itself does nothing, so scrolling past a card never disturbs it.
  return <div ref={box} className={'ba-img' + (anim ? ' anim' : '') + (fit ? ' fit' : '')} style={{ ['--p' as any]: p + '%' }}>
    <img src={cld(before, fit ? 1600 : 900)} alt={'قبل: ' + device} loading="lazy" decoding="async" draggable={false} onError={() => setBad(true)} />
    <img className="ba-top" src={cld(after, fit ? 1600 : 900)} alt={'بعد: ' + device} loading="lazy" decoding="async" draggable={false} onError={() => setBad(true)} />
    <span className="ba-tag ba-a">بعد الصيانة</span><span className="ba-tag ba-b">زي ما استلمناه</span>
    <i className="ba-line">
      <b role="slider" tabIndex={0} aria-label={'قبل وبعد: ' + device} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p)}
        onPointerDown={e => { e.stopPropagation(); setAnim(false); e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e.clientX); }}
        onKeyDown={e => { if (e.key === 'ArrowLeft') { e.preventDefault(); setP(v => Math.min(100, v + 5)); } if (e.key === 'ArrowRight') { e.preventDefault(); setP(v => Math.max(0, v - 5)); } }} />
    </i>
  </div>;
}

// Full-screen viewer, opened from a job card with the same circle reveal and chrome as the 3D lab.
function Viewer({ rows, start, origin, onClose }: { rows: any[]; start: number; origin: { x: string; y: string }; onClose: () => void }) {
  const [i, setI] = useState(start), [out, setOut] = useState(false), r = rows[i], todo = steps(r.work);
  const close = () => { if (out) return; setOut(true); setTimeout(onClose, 380); };
  const go = (d: number) => setI(v => (v + d + rows.length) % rows.length);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') go(1); if (e.key === 'ArrowRight') go(-1); };
    addEventListener('keydown', key); const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', key); document.body.style.overflow = prev; };
  }, []);
  return <div className={'pl-modal' + (out ? ' out' : '')} style={{ ['--ox' as any]: origin.x, ['--oy' as any]: origin.y }} role="dialog" aria-modal="true" aria-label={'قبل وبعد: ' + r.device}>
    <div className="pl-stage ba-vstage">
      <div className="ba-vwrap"><Compare key={r.id} before={r.before_url} after={r.after_url} device={r.device} fit /></div>
      <div className="pl-top"><button type="button" className="pl-x" onClick={close} aria-label="إغلاق"><LuX aria-hidden="true" /></button><b>قبل وبعد</b></div>
      <p className="pl-tip">اسحب الخط وشوف الفرق.</p>
    </div>
    <div className="pl-panel">
      <div className="pl-nav"><small>{i + 1} من {rows.length}</small><span className="grow" />
        <button type="button" className="pl-step" onClick={() => go(1)} aria-label="اللي بعده"><LuChevronRight aria-hidden="true" /></button>
        <button type="button" className="pl-step" onClick={() => go(-1)} aria-label="اللي قبله"><LuChevronLeft aria-hidden="true" /></button></div>
      <div key={r.id} className="pl-card2 pl-scroll"><h3><bdi>{r.device}</bdi></h3>
        <small className="ba-when"><LuCalendarDays aria-hidden="true" />اتسلّم {day(r.done_at)}</small>
        {r.details && <><h4>التفاصيل</h4><p className="ba-details">{r.details}</p></>}
        <h4>اللي اتعمل في الجهاز</h4>
        {todo.length ? <ul className="ba-done">{todo.map(t => <li key={t}><LuCircleCheck aria-hidden="true" />{t}</li>)}</ul> : <p>صيانة وفحص كامل قبل التسليم.</p>}</div>
    </div>
  </div>;
}

export default function Gallery({ active }: { active: boolean }) {
  const [rows, setRows] = useState<any[] | null>(null), [failed, setFailed] = useState(false), [has, setHas] = useState(false), [snd, setSnd] = useState(false);
  const [view, setView] = useState<{ i: number; x: string; y: string } | null>(null), [page, setPage] = useState(0), top = useRef<HTMLDivElement>(null);
  const voice = useVoice(BEFORE_AFTER), played = useRef(false);
  useEffect(() => {
    db.rpc('public_gallery').then(({ data, error }) => {
      if (!error) { setRows(data || []); try { localStorage.setItem('gallery', JSON.stringify(data || [])); } catch {} return; }
      try { const old = localStorage.getItem('gallery'); if (old) return setRows(JSON.parse(old)); } catch {}
      setFailed(true); });
    fetch(BEFORE_AFTER[0].src, { method: 'HEAD' }).then(r => setHas(r.ok && (r.headers.get('content-type') || '').includes('audio'))).catch(() => {});
    setSnd(getPref() === 'on');
  }, []);
  // The comment plays once, the first time the tab is opened, if the visitor chose sound.
  useEffect(() => { if (active && has && rows?.length && snd && !played.current) { played.current = true; const id = setTimeout(voice.play, 500); return () => clearTimeout(id); } }, [active, has, rows, snd]);
  useEffect(() => { if (!active || view) voice.stop(); }, [active, view]);
  const toggle = () => { if (snd) { voice.stop(); setPref('off'); setSnd(false); } else { setPref('on'); unlock(); setSnd(true); voice.play(); } };
  const openAt = (i: number, el: HTMLElement) => { const b = el.getBoundingClientRect(); setView({ i, x: b.left + b.width / 2 + 'px', y: b.top + b.height / 2 + 'px' }); };
  const pages = Math.max(1, Math.ceil((rows?.length || 0) / PER)), at = Math.min(page, pages - 1);
  const goPage = (n: number) => { setPage(n); voice.stop(); requestAnimationFrame(() => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })); };
  if (!rows) return failed ? <p role="alert" className="fail">مقدرناش نحمّل الشغل، جرّب تاني بعد شوية.</p> : <Loader />;
  return <div className="ba" ref={top}>
    <PageHero plain icon={LuImages} title="قبل وبعد" sub="شغل حقيقي طلع من عندنا. حرّك الخط وشوف الفرق بنفسك.">
      {rows.length > 0 && <span className="phero-stat"><b>{rows.length}</b>جهاز اتصلح</span>}
      {has && <SoundBtn on={snd} toggle={toggle}/>}
    </PageHero>
    <Caption v={voice} className="ba-cap" />
    {!rows.length && <p className="ba-empty">لسه مفيش شغل معروض. هنضيف هنا أول ما نخلّص.</p>}
    <div className="ba-list">{rows.slice(at * PER, at * PER + PER).map((r, k) => { const n = at * PER + k; return <article key={r.id} className="ba-stage">
      <div className="ba-frame"><Compare before={r.before_url} after={r.after_url} device={r.device} dir={n % 2 === 0 ? 1 : -1} /></div>
      <div className="ba-rep">
        <div className="ba-rh"><h2><bdi>{r.device}</bdi></h2><button type="button" className="ba-open" onClick={e => openAt(n, e.currentTarget)} aria-label={'افتح ' + r.device + ' بالتفصيل'}><LuMaximize2 aria-hidden="true" /><span>بالتفصيل</span></button></div>
        <small className="ba-when"><LuCalendarDays aria-hidden="true" />اتسلّم {day(r.done_at)}</small>
        {steps(r.work).length > 0 && <ul className="ba-done">{steps(r.work).slice(0, SHOW).map(t => <li key={t}><LuCircleCheck aria-hidden="true" />{t}</li>)}{steps(r.work).length > SHOW && <li className="more">+{steps(r.work).length - SHOW}</li>}</ul>}
      </div></article>; })}</div>
    {pages > 1 && <nav className="ba-pager" aria-label="صفحات قبل وبعد">
      <button type="button" className="pl-step" disabled={at === 0} onClick={() => goPage(at - 1)} aria-label="الصفحة اللي قبلها"><LuChevronRight aria-hidden="true" /></button>
      {Array.from({ length: pages }, (_, n) => <button key={n} type="button" className="ba-pg" aria-current={n === at ? 'page' : undefined} onClick={() => goPage(n)} aria-label={'صفحة ' + (n + 1)}>{n + 1}</button>)}
      <button type="button" className="pl-step" disabled={at === pages - 1} onClick={() => goPage(at + 1)} aria-label="الصفحة اللي بعدها"><LuChevronLeft aria-hidden="true" /></button></nav>}
    {view && <Viewer rows={rows} start={view.i} origin={{ x: view.x, y: view.y }} onClose={() => setView(null)} />}
  </div>;
}
