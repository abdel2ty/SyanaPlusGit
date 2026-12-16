'use client';
import { useEffect, useRef, useState } from 'react';
import { LuPlay, LuPause, LuRotateCcw } from 'react-icons/lu';
import { FaWhatsapp } from 'react-icons/fa6';
import { useShop } from '@/lib/shop';
import { wa } from '@/lib/db';
import { WORDS, EMPH } from '@/lib/reelData';

// One continuous clip, public/sfx/reel.mp3: the two voice files joined with no gap (the second one starts at O).
// Every time below is in seconds of that single file. who: 0 customer, 1 technician. pose: 1 hand raised, 2 hand raised and open.
// open: when the hand opens inside the line. Word start times (WORDS) and voice stress (EMPH) come from the audio itself, see lib/reelData.ts.
const O = 9.27;
const FIN = 10.0;   // the closing shot (slow zoom + black and white) starts here so it lands as the speech ends
const REST = 12.33;  // the last word is out: both stand still, mouth closed
const LEAD = 0.06;  // a word shows a touch ahead of the voice so it never reads late
const CUT = 2.76;   // the pause between the first and second lines
const S = [
  { a: 0, b: CUT, who: 0, pose: 1, open: 99, text: 'أنا مبقولش الشغل وحش ياسطى حامد.' },
  { a: CUT, b: 7.62, who: 0, pose: 1, open: 5.05, text: 'لو أي حد في مصر هيعمل الشغل ده، بصراحة مش هياخد أكتر من 15 ألف جنيه.' },
  { a: 7.62, b: O, who: 1, pose: 1, open: 99, text: 'وأنا مش أي صنايعي في مصر.' },
  { a: O, b: 999, who: 1, pose: 2, open: 0, text: 'تقريبًا كده اللي دلّك على رضوان البرنس نسي يدلّك على سعره.' },
];
type Seg = (typeof S)[number];
const E = Array.from({ length: EMPH.length / 2 }, (_, k) => +EMPH.slice(2 * k, 2 * k + 2) / 99);
// How stressed the voice is at time t (0 calm .. 1 strong accent).
const stress = (t: number) => { const x = t * 40, k = Math.floor(x); return k < 0 || k >= E.length - 1 ? 0 : E[k] + (E[k + 1] - E[k]) * (x - k); };

// How many words of line j have started being said at time t.
const spoken = (j: number, t: number) => WORDS[j].filter(at => at <= t).length;

// Critically damped spring: the camera keeps its speed when the target changes, so it never jerks.
const spring = (s: { p: number; v: number }, to: number, w: number, dt: number) => {
  const d = s.p - to, m = (s.v + w * d) * dt, e = Math.exp(-w * dt);
  s.v = (s.v - w * m) * e; s.p = to + (d + m) * e;
};

export default function Reel() {
  const shop = useShop(), cam = useRef<HTMLDivElement>(null);
  const au = useRef<HTMLAudioElement>(null), box = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(-1), [n, setN] = useState(0), [hand, setHand] = useState(1), chars = useRef<(HTMLDivElement | null)[]>([]), k = useRef(0), [playing, setPlaying] = useState(false), [done, setDone] = useState(false), [fin, setFin] = useState(false), [rest, setRest] = useState(false), clock = useRef({ ct: -1, w: 0 });
  const toggle = () => {
    const a = au.current!;
    if (playing) return a.pause();
    if (done || a.ended) { a.currentTime = 0; setDone(false); setFin(false); setRest(false); setI(-1); setN(0); }
    a.play().catch(() => setPlaying(false));
  };
  useEffect(() => {
    let raf = 0, last = performance.now();
    const X = { p: 0, v: 0 }, Y = { p: 0, v: 0 }, Z = { p: 1, v: 0 };
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = () => {
      raf = requestAnimationFrame(tick); const a = au.current; if (!a) return;
      // some phones report currentTime in coarse steps: fill the gaps with the wall clock so the text runs smoothly
      const now = performance.now(), c = clock.current;
      if (a.currentTime !== c.ct) { c.ct = a.currentTime; c.w = now; }
      const t = a.paused || a.ended ? a.currentTime : c.ct + Math.min(0.25, (now - c.w) / 1000);
      const j = a.paused || a.ended ? -1 : S.findIndex(s => t >= s.a && t < s.b);
      if (j >= 0) { setI(j); setN(spoken(j, t + LEAD)); setHand(t >= S[j].open ? 2 : S[j].pose); if (t >= FIN) setFin(true); if (t >= REST) setRest(true); }
      // camera: leans to the speaker just before they start, then closes in for the last shot
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const W = box.current?.clientWidth || innerWidth, vw = innerWidth / 100, vh = innerHeight / 100;
      const fin = a.ended || t >= FIN, next = t > 0 ? S.find(s => t + 0.3 >= s.a && t + 0.3 < s.b) ?? S[S.length - 1] : null;
      const x = fin ? Math.max(-59 * vw, -67.3 * vw) : next ? (next.who ? -0.13 : 0.13) * W : 0;
      const y = fin ? Math.max(-44 * vh, Math.min(72 * vh, -103.6 * vh + 378.4 + 149.2 * vw)) : 0;
      const z = fin ? 2.2 : next ? 1.3 : 1;
      const om = still ? 60 : fin ? 2.3 : 3;
      spring(X, x, om, dt); spring(Y, y, om, dt); spring(Z, z, om, dt);
      if (cam.current) cam.current.style.transform = `translate3d(${X.p.toFixed(2)}px,${Y.p.toFixed(2)}px,0) scale(${Z.p.toFixed(4)})`;
      // The speaker moves with the voice: only stressed syllables lift them, calm speech leaves them still.
      const want = j >= 0 && t < REST ? Math.pow(stress(t), 1.5) : 0;
      k.current += (want - k.current) * (want > k.current ? 0.35 : 0.12);
      chars.current.forEach((el, w) => el?.style.setProperty('--k', (S[Math.max(j, 0)].who === w && j >= 0 ? k.current : 0).toFixed(3)));
    };
    tick();
    au.current?.play().catch(() => {});   // opening the tab starts it; if the browser refuses, the play button is there
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) au.current?.pause(); }, { threshold: 0.25 });
    if (box.current) io.observe(box.current);
    return () => { cancelAnimationFrame(raf); io.disconnect(); au.current?.pause(); };
  }, []);
  // once the last word is out nobody talks: both stand at rest (pose 0: mouth closed, hands down)
  const line = rest ? null : i >= 0 ? S[i] : null;

  return <div ref={box} className={'rl' + (line ? ' s' + line.who : '') + (fin ? ' fin' : '') + (playing ? ' on' : '') + (done ? ' end' : '')}>
    <audio ref={au} preload="auto" src="/sfx/reel.mp3" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setDone(true); setFin(true); setRest(true); setPlaying(false); }} />
    <div className="rl-cam" ref={cam}><div className="rl-h1"><div className="rl-h2">
      <img className="rl-bg" src="/reel/bg.jpg" alt="" draggable={false} />
      {[0, 1].map(w => <div key={w} ref={el => { chars.current[w] = el; }} className={'rl-ch c' + w}>
        {[0, 1, 2].map(p => <img key={p} src={`/reel/${w ? 't' : 'c'}${p}.webp`} alt="" className={p === (line?.who === w ? hand : 0) ? 'v' : ''} />)}
      </div>)}
    </div></div></div>
    <div className="rl-grade" aria-hidden="true" />
    {line && !done && <div key={i} className={'rl-cap w' + line.who}><p aria-live="off">{line.text.split(' ').map((w, k) => {
      // the whole line is laid out from the start (nothing jumps); each word appears as it is said
      return <span key={k} className={k < n - 1 ? 'said' : k === n - 1 ? 'now' : ''}>{w}{' '}</span>;
    })}</p></div>}
    <button type="button" className="rl-btn" onClick={toggle} aria-label={playing ? 'وقّف' : 'شغّل الفيديو'}>
      {!playing && !done && <span><LuPlay /></span>}{playing && <LuPause className="rl-p" />}</button>
    {done && <div className="rl-end">
      <img src="/logo-white.png" alt="صيانة بلس" />
      <p>عندك عطل؟ اسأل عن سعره قبل ما تصلّح.</p>
      <a className="rl-wa" data-snd href={wa(shop.whatsapp, 'عايز أعرف سعر تصليح جهازي.')} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true" />اسأل على واتساب</a>
      <button type="button" className="rl-again" onClick={toggle}><LuRotateCcw aria-hidden="true" />شوفه تاني</button>
    </div>}
  </div>;
}
