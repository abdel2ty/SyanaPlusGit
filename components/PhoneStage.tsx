'use client';
import { useEffect, useRef, useState } from 'react';
import PhoneStageLite from './PhoneStageLite';
import type { Rect, Stage } from './phone3d/stage';
import { startWaves } from './phone3d/waves';

// Big screens: an empty stage with a real 3D phone (three.js, see components/phone3d). Drag to turn it; tap "ادخل الموقع" on its
// screen and it turns front-on and locks, and the site opens inside the screen. The site runs in an iframe laid exactly over the
// 3D screen, which is 430 x 932 css px - the phone viewport - so every phone style, media query and fixed bar behaves as on a phone.
// Once the phone is locked it glides to the left and a second, larger copy of the site (same phone layout, scaled up so it is readable)
// opens on the right. The two copies are kept in sync (scroll, tab taps, page changes) by syncFrames() below.
// three.js is only downloaded here (dynamic import), never on phones. Without WebGL we fall back to the lighter CSS-only phone.
const CSS = { w: 430, h: 932, r: 57 };
const hasGL = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } };
const clock = () => new Date().toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Africa/Cairo' }).replace(/\s*ص$/, ' صباحًا').replace(/\s*م$/, ' مساءً');
const dateText = () => new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' });

// ---- keeps the phone's copy of the site and the large copy moving together --------------------------------------------------------
// Both frames are same-origin and render the very same page, so whatever a person does in one is replayed in the other:
// scroll, taps, typing, choices in lists, form submits and page changes. Only real user events are mirrored (isTrusted), so a replayed
// event can never bounce back. Links are left to the page-change sync, and actions that write data (marked data-nosync) are done once,
// in the frame that was used; the other frame then just reloads to show the result.
// Finding the same element in the other frame: first by its position under <main> (the page itself), and if the two pages differ a little
// (an install button that only one of them shows, say) by what it is: same tag, same classes, same text, same turn among its twins.
const rootOf = (d: Document, inMain: boolean) => (inMain ? d.getElementById('main') : d.documentElement);
const pathOf = (el: Element) => { const main = el.closest('#main'), p: number[] = []; for (let n: Element | null = el; n && n.parentElement && n !== (main || n.ownerDocument.documentElement); n = n.parentElement) p.push(Array.prototype.indexOf.call(n.parentElement.children, n)); return { main: !!main && main !== el, p: p.reverse() }; };
const same = (a: Element, b: Element) => a.tagName === b.tagName && a.getAttribute('class') === b.getAttribute('class') && (a.textContent || '').trim() === (b.textContent || '').trim();
const find = (d: Document, from: Element) => {
  const { main, p } = pathOf(from); let n: Element | undefined | null = rootOf(d, main);
  for (const i of p) n = n?.children[i];
  if (n && same(n, from)) return n;
  const mine = [...from.ownerDocument.querySelectorAll(from.tagName)].filter(x => same(x, from)), at = mine.indexOf(from);
  return [...d.querySelectorAll(from.tagName)].filter(x => same(x, from))[at] || (n && n.tagName === from.tagName ? n : null);
};
function syncFrames(getA: () => HTMLIFrameElement | null, getB: () => HTMLIFrameElement | null, on: () => boolean) {
  const mute = new WeakMap<Window, number>(), seen = new WeakMap<Window, string>();
  const wire = (me: HTMLIFrameElement, other: HTMLIFrameElement) => {
    let w: Window | null = null, d: Document | null = null;
    try { w = me.contentWindow; d = me.contentDocument; } catch { return; }
    // The window object can survive a page load while its document is replaced, so each is marked on its own.
    if (!w || !d || !d.documentElement || !d.body || (d as any).__sx) return;
    (d as any).__sx = 1;
    const peer = () => { try { const o = other.contentWindow; return o && o.document.body ? o : null; } catch { return null; } };
    const twin = (e: Event, tag?: string, to?: Element | null) => { const o = peer(), t = (to || e.target) as Element | null; if (!o || !t || !on() || !e.isTrusted) return null; const el = find(o.document, t); return el && (!tag || el.tagName === tag) ? { o, el: el as any, t: t as any } : null; };
    // scroll
    if (!(w as any).__sxs) { (w as any).__sxs = 1; w.addEventListener('scroll', () => {
      const o = peer(), mine = w!; if (!o || !on() || performance.now() < (mute.get(mine) || 0)) return;
      if (Math.abs(o.scrollY - mine.scrollY) < 1) return;
      mute.set(o, performance.now() + 140); o.scrollTo({ top: mine.scrollY, left: 0, behavior: 'instant' as ScrollBehavior });
    }, { passive: true }); }
    // taps on anything that is not a link, a field or a submit button (those have their own mirrors below)
    d.addEventListener('click', e => {
      const t = e.target as Element | null; if (!t?.closest || t.closest('a[href],input,textarea,select,label,canvas')) return;
      const btn = t.closest('button') as HTMLButtonElement | null; if (btn?.form && btn.type !== 'button') return;
      const m = twin(e, undefined, btn || t.closest('summary,[role=button]') || t); if (!m) return;
      if (t.closest('[data-nosync]')) { setTimeout(() => { try { m.o.location.reload(); } catch {} }, 1400); return; }
      setTimeout(() => (m.el as HTMLElement).click?.(), 0);
    }, true);
    // typing, choosing, ticking
    const field = (e: Event) => {
      const m = twin(e); if (!m) return; const { el, t } = m, o = m.o as any, type = (t.type || '').toLowerCase();
      if (type === 'checkbox' || type === 'radio') { if (el.checked !== t.checked) el.click(); return; }
      if (el.value === t.value) return;
      const proto = el.tagName === 'SELECT' ? o.HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? o.HTMLTextAreaElement.prototype : o.HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, t.value);
      el.dispatchEvent(new o.Event('input', { bubbles: true })); el.dispatchEvent(new o.Event('change', { bubbles: true }));
    };
    d.addEventListener('input', field, true); d.addEventListener('change', field, true);
    // forms: the fields are already mirrored, so the same submit runs in the other frame
    d.addEventListener('submit', e => { const m = twin(e, 'FORM'); if (!m || (e.target as Element).closest('[data-nosync]')) return; setTimeout(() => (m.el as HTMLFormElement).requestSubmit(), 60); }, true);
  };
  const tick = () => {
    const a = getA(), b = getB(); if (!a || !b) return;
    wire(a, b); wire(b, a);
    if (!on()) return;
    try {
      const wa = a.contentWindow!, wb = b.contentWindow!, ua = wa.location.pathname + wa.location.search, ub = wb.location.pathname + wb.location.search;
      const pa = seen.get(wa), pb = seen.get(wb);
      if (ua !== ub) {
        // whichever frame moved since the last look is the leader; the other one follows
        const [, to, url] = pa !== undefined && pa !== ua ? [wa, wb, ua] : pb !== undefined && pb !== ub ? [wb, wa, ub] : [null, null, ''] as any;
        if (to) { const r = (to as any).next?.router; if (r?.push) r.push(url); else to.location.assign(url); }
      }
      seen.set(wa, ua); seen.set(wb, ub);
    } catch {}
  };
  const id = setInterval(tick, 350); tick();
  return () => clearInterval(id);
}

const TB = 46;   // height of the browser-style bar on top of the enlarged copy

export default function PhoneStage({ src: first }: { src: string }) {
  const [src] = useState(first);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [open, setOpen] = useState(false), [rect, setRect] = useState<Rect | null>(null), [loaded, setLoaded] = useState(false), [late, setLate] = useState(false);
  const [now, setNow] = useState({ t: '', d: '' });
  const [vp, setVp] = useState({ w: 1280, h: 800 }), [closed, setClosed] = useState(false), [gone, setGone] = useState(false), [url, setUrl] = useState({ h: '', p: '' }), [canBack, setCanBack] = useState(false);
  // The window keeps its own list of the pages it has shown. The browser's own back would walk the history shared with the phone's copy
  // (which is also being moved by the sync), and so undo the wrong frame.
  const trail = useRef<string[]>([]), pending = useRef<{ url: string; until: number } | null>(null);
  const lay = useRef({ left: 0, top: 0, w: 0, h: 0, sx: 0 });
  const host = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), scr = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null), big = useRef<HTMLIFrameElement>(null), waves = useRef<HTMLCanvasElement>(null), rectRef = useRef<Rect | null>(null), openRef = useRef(false);

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        if (!hasGL() || !host.current) throw new Error('no webgl');
        const { createStage } = await import('./phone3d/stage');
        if (dead || !host.current) return;
        const s = await createStage(host.current, { onLocked: r => { setRect(r); setOpen(true); }, onRect: setRect });
        if (dead) { s.dispose(); return; }
        stage.current = s; setStatus('ready');
      } catch { if (!dead) setStatus('fallback'); }
    })();
    return () => { dead = true; stage.current?.dispose(); stage.current = null; };
  }, []);
  useEffect(() => {
    const f = () => { const n = { t: clock(), d: dateText() }; setNow(n); stage.current?.setNow(n.t, n.d); }; f();
    const id = setInterval(f, 15000); return () => clearInterval(id);
  }, [status]);
  useEffect(() => { if (!open) return; const id = setTimeout(() => setLate(true), 7000); return () => clearTimeout(id); }, [open]);

  // status band and home bar take the colour of whatever page is showing
  useEffect(() => {
    if (!open) return;
    const read = () => {
      try {
        const d = frame.current?.contentDocument, el = scr.current; if (!d || !el) return;
        let c = getComputedStyle(d.body).backgroundColor;
        if (!c || /rgba\(.*,\s*0\)$/.test(c) || c === 'transparent') c = getComputedStyle(d.documentElement).backgroundColor;
        const m = c.match(/\d+(\.\d+)?/g); if (!m || m.length < 3 || (m[3] !== undefined && +m[3] === 0)) return;
        const lum = (0.299 * +m[0] + 0.587 * +m[1] + 0.114 * +m[2]) / 255;
        el.style.setProperty('--sbg', `rgb(${m[0]},${m[1]},${m[2]})`); el.style.setProperty('--sfg', lum > 0.5 ? '#0b1f28' : '#ffffff');
      } catch {}
    };
    read(); const id = setInterval(read, 700); return () => clearInterval(id);
  }, [open]);
  useEffect(() => { const f = () => setVp({ w: innerWidth, h: innerHeight }); f(); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []);
  rectRef.current = rect; openRef.current = open;
  // the waves are an ad-style flourish for the lock screen only: they stop once the visitor has entered
  useEffect(() => {
    const cv = waves.current; if (!cv) return;
    return startWaves(cv, () => rectRef.current && { x: rectRef.current.left + rectRef.current.width / 2, y: rectRef.current.top + rectRef.current.height / 2 }, () => !openRef.current, matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);
  const show = open && (loaded || late);
  useEffect(() => { if (!show) return; return syncFrames(() => frame.current, () => big.current, () => true); }, [show]);
  useEffect(() => { if (show) frame.current?.focus(); }, [show]);
  // the address bar of the enlarged copy shows whatever page is open in it
  useEffect(() => {
    if (!show) return;
    const read = () => {
      try {
        const l = big.current?.contentWindow?.location; if (!l || l.href === 'about:blank') return;
        const p = (l.pathname === '/' ? '' : l.pathname) + l.search; setUrl(u => u.h === l.host && u.p === p ? u : { h: l.host, p });
        const full = l.pathname + l.search, t = trail.current, pend = pending.current;
        if (pend && (full === pend.url || performance.now() > pend.until)) pending.current = null;   // the page we sent it back to has arrived
        else if (pend) return;                                                                         // still on its way: do not record the old page again
        if (t[t.length - 1] !== full) { t.push(full); if (t.length > 40) t.shift(); }
        setCanBack(t.length > 1);
      } catch {}
    };
    read(); const id = setInterval(read, 300); return () => clearInterval(id);
  }, [show]);
  // Closing the window takes the visitor all the way back to the first screen: the window and funnel go away, the phone glides back to the
  // middle, locks off and turns to face the viewer again, and the waves come back. Entering again starts the site from scratch.
  const closePane = () => {
    if (closed) return; setClosed(true);
    setTimeout(() => setGone(true), 650);
    setTimeout(() => {
      stage.current?.leave(); setOpen(false); setLoaded(false); setLate(false); setUrl({ h: '', p: '' }); setClosed(false); setGone(false); trail.current = []; pending.current = null; setCanBack(false);
    }, 850);
  };
  const navBig = (what: 'back' | 'reload') => {
    try {
      const w = big.current?.contentWindow; if (!w) return;
      if (what === 'reload') { w.location.reload(); return; }
      const t = trail.current; if (t.length < 2) return;
      t.pop(); const target = t[t.length - 1]; setCanBack(t.length > 1);
      pending.current = { url: target, until: performance.now() + 3500 };
      const r = (w as any).next?.router; if (r?.push) r.push(target); else w.location.assign(target);   // the phone's copy follows through the sync
    } catch {}
  };

  if (status === 'fallback') return <PhoneStageLite src={src}/>;
  // the overlay is a hair larger than the 3D screen so no edge of the lock screen shows around it
  const k = rect ? (rect.width + 1.2) / CSS.w : 1;
  // Side by side: the phone on the left, the enlarged copy on the right (a browser-style window), the pair centred. The copy is the same
  // 430 x 854 page scaled up (never re-laid-out), and it never drops below scale 1, so it is always bigger than the phone's screen.
  const VIEW = { w: CSS.w, h: CSS.h - 78 }, phoneW = rect ? rect.width * 1.06 : 300, GAP = 128, M = 52;
  const avail = vp.h - 2 * M - TB, sWide = (vp.w - 2 * M - phoneW - GAP) / VIEW.w;
  const sc = Math.min(1.6, sWide, Math.max(avail / VIEW.h, 1)), fits = show && !!rect && sc >= 0.8, twin = fits && !closed, mounted = fits && !gone;
  const lh = Math.min(VIEW.h, avail / sc), pw = VIEW.w * sc, ph = lh * sc, group = twin ? phoneW + GAP + pw : phoneW, x0 = (vp.w - group) / 2;
  // once the window is closed it keeps its last position while it fades out, instead of jumping to where the centred phone would put it
  if (twin) lay.current = { left: x0 + phoneW + GAP, top: (vp.h - ph - TB) / 2, w: pw, h: ph + TB, sx: x0 + phoneW };
  const L = lay.current.w ? lay.current : { left: x0 + phoneW + GAP, top: (vp.h - ph - TB) / 2, w: pw, h: ph + TB, sx: x0 + phoneW };
  // the wide end covers only the middle of the window's edge, so it stays clear of the corners
  const beamTop = L.top + L.h / 2 - L.h * 0.45, beamBot = L.top + L.h / 2 + L.h * 0.45, bx = L.left + 1;
  const beamY = rect ? rect.top + rect.height / 2 : vp.h / 2;
  const shift = twin ? x0 + phoneW / 2 - vp.w / 2 : 0;
  return <div className={'ps ps3' + (show ? ' is-open' : '') + (twin ? ' is-twin' : '')} role="main" id="main">
    <h1 className="sr-only">صيانة بلس</h1>
    <canvas ref={waves} className={'ps3-waves' + (open ? ' off' : '')} aria-hidden="true"/>
    <div className="ps3-wrap" style={{ transform: `translateX(${shift}px)` }}>
    <div className="ps3-host" ref={host}/>
    {rect && <div ref={scr} className={'ps3-scr' + (show ? ' on' : '')} aria-hidden={!show}
      style={{ left: rect.left - 0.6, top: rect.top - 0.6, width: CSS.w, height: CSS.h, borderRadius: CSS.r, transform: `scale(${k})` }}>
      <div className="ps-view">{open && <iframe ref={frame} src={src} title="صيانة بلس" onLoad={() => setLoaded(true)}/>}</div>
      <div className="ps-sb" dir="ltr" aria-hidden="true">
        <b>{now.t.split(' ')[0]}</b>
        <span className="ps-ind">
          <svg width="19" height="12" viewBox="0 0 19 12" fill="currentColor"><rect x="0" y="8" width="3.4" height="4" rx="1"/><rect x="5" y="5.4" width="3.4" height="6.6" rx="1"/><rect x="10" y="2.8" width="3.4" height="9.2" rx="1"/><rect x="15" y="0" width="3.4" height="12" rx="1"/></svg>
          <svg width="17" height="12" viewBox="0 0 17 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M1.5 4.2a10 10 0 0 1 14 0"/><path d="M4 6.9a6.4 6.4 0 0 1 9 0"/><circle cx="8.5" cy="10" r=".9" fill="currentColor"/></svg>
          <svg width="28" height="13" viewBox="0 0 28 13" fill="currentColor"><rect x=".5" y=".5" width="23" height="12" rx="3.6" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2.4"/><rect x="25" y="4.3" width="2" height="4.4" rx="1" opacity=".45"/></svg>
        </span>
      </div>
      <i className="ps-island" aria-hidden="true"/><i className="ps-home" aria-hidden="true"/>
    </div>}
    </div>
    {rect && <svg className={'ps3-beam' + (twin ? ' on' : '')} aria-hidden="true" style={{ width: vp.w, height: vp.h }} viewBox={`0 0 ${vp.w} ${vp.h}`}>
      <defs>
        <linearGradient id="beam" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#1f9ad3" stopOpacity=".75"/><stop offset="1" stopColor="#1f9ad3" stopOpacity=".16"/></linearGradient>
        <linearGradient id="beamShine" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0"/><stop offset=".5" stopColor="#fff" stopOpacity=".55"/><stop offset="1" stopColor="#fff" stopOpacity="0"/>
          <animateTransform attributeName="gradientTransform" type="translate" from="-1 0" to="1 0" dur="2.6s" repeatCount="indefinite"/></linearGradient>
      </defs>
      <polygon points={`${L.sx - 2},${beamY - 62} ${bx},${beamTop} ${bx},${beamBot} ${L.sx - 2},${beamY + 62}`} fill="url(#beam)"/>
      <polygon points={`${L.sx - 2},${beamY - 62} ${bx},${beamTop} ${bx},${beamBot} ${L.sx - 2},${beamY + 62}`} fill="url(#beamShine)"/>
      <path d={`M${L.sx - 2} ${beamY - 62}L${bx} ${beamTop}M${L.sx - 2} ${beamY + 62}L${bx} ${beamBot}`} stroke="#1f9ad3" strokeOpacity=".8" strokeWidth="2" fill="none"/>
    </svg>}
    {open && <div className={'ps3-pane' + (twin ? ' on' : '')} aria-hidden={!twin} style={{ left: L.left, top: L.top, width: L.w, height: L.h }}>
      <div className="ps3-bar" dir="ltr">
        <div className="ps3-nav">
          <button type="button" aria-label="رجوع" disabled={!canBack} onClick={() => navBig('back')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button>
          <button type="button" aria-label="تحديث" onClick={() => navBig('reload')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 12a8 8 0 1 1-2.4-5.7M20 4v5h-5"/></svg></button>
        </div>
        <div className="ps3-addr">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
          <span><b>{url.h}</b>{url.p}</span>
        </div>
        <button type="button" className="ps3-x" aria-label="إغلاق" onClick={closePane}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div className="ps3-view" style={{ height: L.h - TB }}>
        <div className="ps3-pane-in" style={{ width: VIEW.w, height: lh, transform: `scale(${sc})` }}>{mounted && <iframe ref={big} src={src} title="نسخة مكبّرة من الموقع" tabIndex={-1}/>}</div>
      </div>
    </div>}
    <button type="button" className="ps3-key" onClick={() => stage.current?.enter()} disabled={open || status !== 'ready'}>ادخل الموقع</button>
  </div>;
}
