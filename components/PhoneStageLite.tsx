'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LuArrowLeft } from 'react-icons/lu';

// Big screens (laptop, desktop, tablet) see an empty stage with a phone in the middle. The phone can be turned in 3D by dragging.
// Tapping "ادخل الموقع" on its screen turns it to face front, locks it, and opens the site INSIDE the screen as an iframe.
// An iframe is what keeps every phone style untouched: its viewport is 430px wide, so the site's own media queries, 100dvh and
// position:fixed bars all behave exactly as on a real phone. Nothing in the site's CSS needs to know about the frame.
//
// Sizes are mirrored in stage.css (W/H/R/D) - change them together.
const SW = 430, SH = 932, BZ = 13;          // screen, bezel
const W = SW + BZ * 2, H = SH + BZ * 2;     // body 456 x 958
const R = 72, D = 46;                       // corner radius, thickness
const TOP = 54, BOT = 24;                   // status band and home-indicator band around the iframe
const WALL = (hue: number, l: number) => `hsl(${hue} 20% ${l}%)`;

type Wall = { w: number; t: string; bg: string };

// The edge of the phone: a ring of flat panels around the rounded-rectangle outline (4 sides + 4 corners cut in 8 pieces each).
// Each panel is as tall as the phone is thick and is shaded by the direction it faces, so the rim reads as rounded titanium.
function buildWalls(): Wall[] {
  const out: Wall[] = [];
  const shade = (a: number) => { const lit = 0.5 + 0.5 * Math.cos(((a + 135) * Math.PI) / 180); return WALL(208, 30 + 30 * lit); };
  const gloss = 'linear-gradient(#0006,#fff5 24%,#0000 50%,#fff5 76%,#0006)';
  const put = (cx: number, cy: number, out_a: number, len: number) => out.push({
    w: len + 1.4,
    t: `translate3d(${cx.toFixed(2)}px,${cy.toFixed(2)}px,${-D / 2}px) rotateZ(${out_a + 90}deg) rotateX(90deg)`,
    bg: `${gloss}, ${shade(out_a)}`,
  });
  put(0, -H / 2, 270, W - 2 * R); put(0, H / 2, 90, W - 2 * R);
  put(-W / 2, 0, 180, H - 2 * R); put(W / 2, 0, 0, H - 2 * R);
  const n = 8, chord = 2 * R * Math.sin(Math.PI / 4 / n);
  ([[1, -1, 270], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]] as const).forEach(([sx, sy, a0]) => {
    const cx = sx * (W / 2 - R), cy = sy * (H / 2 - R);
    for (let k = 0; k < n; k++) {
      const a = a0 + ((k + 0.5) * 90) / n, r = (a * Math.PI) / 180;
      put(cx + R * Math.cos(r), cy + R * Math.sin(r), a, chord);
    }
  });
  return out;
}
// Side buttons (x: -1 = the phone's left edge, 1 = right edge), y offset from the top, height.
const BUTTONS = [[-1, 168, 36], [-1, 238, 64], [-1, 316, 64], [1, 262, 104], [1, 690, 58]] as const;

const clock = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' });
const dateText = () => new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' });

export default function PhoneStageLite({ src: first }: { src: string }) {
  const [src] = useState(first);
  const [phase, setPhase] = useState<'idle' | 'turning' | 'open'>('idle');
  const [ready, setReady] = useState(false), [scale, setScale] = useState(1), [now, setNow] = useState({ t: '', d: '' });
  const body = useRef<HTMLDivElement>(null), screenEl = useRef<HTMLDivElement>(null), frame = useRef<HTMLIFrameElement>(null);
  const walls = useMemo(buildWalls, []);
  const st = useRef<any>({ x: -6, y: -28, vx: 0, vy: 0, drag: false, cap: false, hover: false, moved: 0, px: 0, py: 0, phase: 'idle', t0: 0, ms: 700, fx: 0, fy: 0, ty: 0 });

  // fit the whole phone in the window (leave room for the hint underneath)
  useEffect(() => {
    const f = () => setScale(Math.max(0.4, Math.min(1, (innerHeight - 96) / H, (innerWidth - 24) / (W + 60))));
    f(); addEventListener('resize', f); return () => removeEventListener('resize', f);
  }, []);
  useEffect(() => {
    const f = () => setNow({ t: clock(), d: dateText() }); f();
    const id = setInterval(f, 15000); return () => clearInterval(id);
  }, []);

  // one animation loop: free spin + inertia while idle, an eased turn to the front while entering, nothing once open
  useEffect(() => {
    const s = st.current, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = performance.now();
    const draw = () => {
      const b = body.current; if (!b) return;
      b.style.transform = `rotateX(${s.x}deg) rotateY(${s.y}deg)`;
      const yy = ((((s.y + 180) % 360) + 360) % 360) - 180;
      b.style.setProperty('--gx', `${50 + yy * 1.3}%`);
    };
    const tick = (t: number) => {
      const dt = Math.min(3, (t - last) / 16.67); last = t;
      if (s.phase === 'idle') {
        if (!s.drag) {
          s.y += s.vy * dt + (calm || s.hover ? 0 : 0.18 * dt); s.x += s.vx * dt;
          const damp = Math.pow(0.94, dt); s.vy *= damp; s.vx *= damp;
          s.x += (-6 - s.x) * 0.03 * dt;                       // the tilt settles back
        }
        s.x = Math.max(-40, Math.min(40, s.x)); draw();
      } else if (s.phase === 'turning') {
        const k = Math.min(1, (t - s.t0) / s.ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        s.x = s.fx * (1 - e); s.y = s.fy + (s.ty - s.fy) * e; draw();
        if (k >= 1) { s.phase = 'open'; setPhase('open'); }
      }
      if (s.phase !== 'open') raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
  }, []);

  const enter = () => {
    const s = st.current; if (s.phase !== 'idle') return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    Object.assign(s, { fx: s.x, fy: s.y, ty: Math.round(s.y / 360) * 360, t0: performance.now(), ms: calm ? 1 : 700, phase: 'turning', vx: 0, vy: 0, drag: false });
    setPhase('turning');
    setTimeout(() => setReady(true), 7000);               // never leave the lock screen up if the page is slow
  };

  // Dragging only captures the pointer once it has really moved, so a plain tap still reaches the button on the screen.
  const down = (e: React.PointerEvent) => { const s = st.current; if (s.phase !== 'idle' || e.button) return; Object.assign(s, { drag: true, cap: false, moved: 0, px: e.clientX, py: e.clientY }); };
  const move = (e: React.PointerEvent) => {
    const s = st.current; if (!s.drag) return;
    const dx = e.clientX - s.px, dy = e.clientY - s.py; s.px = e.clientX; s.py = e.clientY; s.moved += Math.abs(dx) + Math.abs(dy);
    if (s.moved > 5 && !s.cap) { s.cap = true; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch {} }
    if (!s.cap) return;
    s.y += dx * 0.45; s.x -= dy * 0.3; s.vy = dx * 0.45; s.vx = -dy * 0.3;
  };
  const up = () => { st.current.drag = false; };
  const key = (e: React.KeyboardEvent) => { const s = st.current; if (s.phase !== 'idle') return; if (e.key === 'ArrowLeft') s.vy -= 7; else if (e.key === 'ArrowRight') s.vy += 7; else if (e.key === 'ArrowUp') s.vx -= 4; else if (e.key === 'ArrowDown') s.vx += 4; };

  // Once open: let the status band and the home bar take the colour of whatever page is showing, and put the keyboard focus in the site.
  useEffect(() => {
    if (phase !== 'open') return;
    const read = () => {
      try {
        const d = frame.current?.contentDocument, el = screenEl.current; if (!d || !el) return;
        let c = getComputedStyle(d.body).backgroundColor;
        if (!c || /rgba\(.*,\s*0\)$/.test(c) || c === 'transparent') c = getComputedStyle(d.documentElement).backgroundColor;
        const m = c.match(/\d+(\.\d+)?/g); if (!m || m.length < 3 || (m[3] !== undefined && +m[3] === 0)) return;
        const lum = (0.299 * +m[0] + 0.587 * +m[1] + 0.114 * +m[2]) / 255;
        el.style.setProperty('--sbg', `rgb(${m[0]},${m[1]},${m[2]})`); el.style.setProperty('--sfg', lum > 0.5 ? '#0b1f28' : '#ffffff');
      } catch {}
    };
    read(); const id = setInterval(read, 700); return () => clearInterval(id);
  }, [phase]);
  useEffect(() => { if (phase === 'open' && ready) frame.current?.focus(); }, [phase, ready]);

  const open = phase === 'open', gone = open && ready;
  return <div className={'ps' + (open ? ' is-open' : '') + (phase === 'turning' ? ' is-turning' : '')} role="main" id="main">
    <h1 className="sr-only">صيانة بلس</h1>
    <div className="ps-fit" style={{ ['--s' as any]: scale }}>
      <div className="ps-shadow" aria-hidden="true"/>
      <div className="ps-cam" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        onPointerEnter={e => { if (e.pointerType === 'mouse') st.current.hover = true; }} onPointerLeave={() => { st.current.hover = false; }}>
        <div className="ps-body" ref={body}>
          {walls.map((w, i) => <i key={i} className="ps-w" aria-hidden="true" style={{ width: w.w, marginLeft: -w.w / 2, transform: w.t, background: w.bg }}/>)}
          {BUTTONS.map(([side, y, h], i) => <i key={i} className="ps-btn" aria-hidden="true" style={{ height: h, marginTop: -h / 2, transform: `translate3d(${side * (W / 2 + 1.5)}px,${y - H / 2 + h / 2}px,${-D / 2}px) rotateY(90deg)` }}/>)}

          <div className="ps-back" aria-hidden="true">
            <div className="ps-plat">
              <i className="ps-lens" style={{ left: 34, top: 28 }}/><i className="ps-lens" style={{ left: 34, top: 154 }}/><i className="ps-lens" style={{ left: 158, top: 91 }}/>
              <i className="ps-flash"/><i className="ps-lidar"/><i className="ps-mic"/>
            </div>
            <img className="ps-mark" src="/logo-light.png" alt="" width={150} draggable={false}/>
          </div>

          <div className="ps-front">
            <div className="ps-screen" ref={screenEl}>
              <div className="ps-view">
                {phase !== 'idle' && <iframe ref={frame} src={src} title="صيانة بلس" onLoad={() => setReady(true)}/>}
              </div>
              <div className="ps-sb" dir="ltr" aria-hidden="true">
                <b>{now.t}</b>
                <span className="ps-ind">
                  <svg width="19" height="12" viewBox="0 0 19 12" fill="currentColor"><rect x="0" y="8" width="3.4" height="4" rx="1"/><rect x="5" y="5.4" width="3.4" height="6.6" rx="1"/><rect x="10" y="2.8" width="3.4" height="9.2" rx="1"/><rect x="15" y="0" width="3.4" height="12" rx="1"/></svg>
                  <svg width="17" height="12" viewBox="0 0 17 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M1.5 4.2a10 10 0 0 1 14 0"/><path d="M4 6.9a6.4 6.4 0 0 1 9 0"/><circle cx="8.5" cy="10" r=".9" fill="currentColor"/></svg>
                  <svg width="28" height="13" viewBox="0 0 28 13" fill="currentColor"><rect x=".5" y=".5" width="23" height="12" rx="3.6" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2.4"/><rect x="25" y="4.3" width="2" height="4.4" rx="1" opacity=".45"/></svg>
                </span>
              </div>
              <i className="ps-island" aria-hidden="true"/>
              <i className="ps-home" aria-hidden="true"/>

              <div className={'ps-lock' + (gone ? ' gone' : '')} aria-hidden={gone}>
                <p className="ps-date">{now.d}</p>
                <p className="ps-time" dir="ltr">{now.t}</p>
                <img className="ps-lockmark" src="/logo-white.png" alt="صيانة بلس" width={190} draggable={false}/>
                <button type="button" className="ps-go" onClick={enter} tabIndex={gone ? -1 : 0}>ادخل الموقع<LuArrowLeft aria-hidden="true"/></button>
              </div>
            </div>
            <i className="ps-glare" aria-hidden="true"/>
          </div>
        </div>
      </div>
    </div>
    <p className="ps-hint" aria-hidden={open}>{phase === 'idle' ? 'اسحب التليفون عشان تلفّه، وبعدين اضغط «ادخل الموقع» على الشاشة' : ''}</p>
  </div>;
}
