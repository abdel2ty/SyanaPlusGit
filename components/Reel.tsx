'use client';
import { useEffect, useRef, useState } from 'react';
import { LuPlay, LuPause, LuRotateCcw } from 'react-icons/lu';
import { FaWhatsapp } from 'react-icons/fa6';
import { useShop } from '@/lib/shop';
import { wa } from '@/lib/db';
import { SYNC, EMPH } from '@/lib/reelData';

// One continuous clip, public/sfx/reel.mp3: the two voice files joined with no gap (the second one starts at O).
// Every time below is in seconds of that single file. who: 0 customer, 1 technician. pose: 1 hand raised, 2 hand raised and open.
// open: when the hand opens inside the line. Word timings (SYNC) and voice stress (EMPH) come from the audio itself, see lib/reelData.ts.
const O = 9.27;
const NAMES = ['الزبون', 'الفني'];
const FIN = 10.0;   // the closing shot (slow zoom + black and white) starts here so it lands as the speech ends
const REST = 12.33;  // the last word is out: both stand still, mouth closed
const LEAD = 0.1;   // text is drawn a touch ahead of the voice so it never reads late
const S = [
  { a: 0, b: 3.64, who: 0, pose: 1, open: 99, text: 'أنا مبقولش الشغل وحش ياسطى حامد.', sync: SYNC[0] },
  { a: 3.64, b: 7.62, who: 0, pose: 1, open: 5.05, text: 'لو أي حد في مصر هيعمل الشغل ده، بصراحة مش هياخد أكتر من 15 ألف جنيه.', sync: SYNC[1] },
  { a: 7.62, b: O, who: 1, pose: 1, open: 99, text: 'وأنا مش أي صنايعي في مصر.', sync: SYNC[2] },
  { a: O, b: 999, who: 1, pose: 2, open: 0, text: 'تقريبًا كده اللي دلّك على رضوان البرنس نسي يدلّك على سعره.', sync: SYNC[3] },
];
type Seg = (typeof S)[number];
const E = Array.from({ length: EMPH.length / 2 }, (_, k) => +EMPH.slice(2 * k, 2 * k + 2) / 99);
// How stressed the voice is at time t (0 calm .. 1 strong accent).
const stress = (t: number) => { const x = t * 40, k = Math.floor(x); return k < 0 || k >= E.length - 1 ? 0 : E[k] + (E[k + 1] - E[k]) * (x - k); };

// How many characters of the line the voice has reached at time t: the text is typed along with the speech.
const typed = (s: Seg, t: number) => {
  const m = s.sync; let r = m[m.length - 1][1];
  if (t <= m[0][0]) r = m[0][1];
  else for (let j = 1; j < m.length; j++) if (t < m[j][0]) { r = m[j - 1][1] + (m[j][1] - m[j - 1][1]) * ((t - m[j - 1][0]) / (m[j][0] - m[j - 1][0] || 1)); break; }
  return Math.round(r * s.text.length);
};

export default function Reel() {
  const shop = useShop(), bar = useRef<HTMLDivElement>(null);
  const au = useRef<HTMLAudioElement>(null), box = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(-1), [n, setN] = useState(0), [hand, setHand] = useState(1), chars = useRef<(HTMLDivElement | null)[]>([]), k = useRef(0), [playing, setPlaying] = useState(false), [done, setDone] = useState(false), [fin, setFin] = useState(false), [rest, setRest] = useState(false), clock = useRef({ ct: -1, w: 0 });
  const toggle = () => {
    const a = au.current!;
    if (playing) return a.pause();
    if (done || a.ended) { a.currentTime = 0; setDone(false); setFin(false); setRest(false); setI(-1); setN(0); }
    a.play().catch(() => setPlaying(false));
  };
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick); const a = au.current; if (!a) return;
      // some phones report currentTime in coarse steps: fill the gaps with the wall clock so the text runs smoothly
      const now = performance.now(), c = clock.current;
      if (a.currentTime !== c.ct) { c.ct = a.currentTime; c.w = now; }
      const t = a.paused || a.ended ? a.currentTime : c.ct + Math.min(0.25, (now - c.w) / 1000);
      const j = a.paused || a.ended ? -1 : S.findIndex(s => t >= s.a && t < s.b);
      if (j >= 0) { setI(j); setN(typed(S[j], t + LEAD)); setHand(t >= S[j].open ? 2 : S[j].pose); if (t >= FIN) setFin(true); if (t >= REST) setRest(true); }
      // story-style progress: one segment per line
      const end = a.duration || REST;
      bar.current?.querySelectorAll<HTMLElement>('i').forEach((el, x) => { const from = S[x].a, to = Math.min(S[x].b, end);
        el.style.setProperty('--p', (a.ended ? 1 : Math.max(0, Math.min(1, (t - from) / (to - from)))).toFixed(3)); });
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
  let pos = 0;

  return <div ref={box} className={'rl' + (line ? ' s' + line.who : '') + (fin ? ' fin' : '') + (playing ? ' on' : '') + (done ? ' end' : '')}>
    <audio ref={au} preload="auto" src="/sfx/reel.mp3" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setDone(true); setFin(true); setRest(true); setPlaying(false); }} />
    <div className="rl-cam"><div className="rl-h1"><div className="rl-h2">
      <img className="rl-bg" src="/reel/bg.jpg" alt="" draggable={false} />
      {[0, 1].map(w => <div key={w} ref={el => { chars.current[w] = el; }} className={'rl-ch c' + w}>
        {[0, 1, 2].map(p => <img key={p} src={`/reel/${w ? 't' : 'c'}${p}.webp`} alt="" className={p === (line?.who === w ? hand : 0) ? 'v' : ''} />)}
      </div>)}
    </div></div></div>
    <div className="rl-grade" aria-hidden="true" />
    <div className="rl-prog" ref={bar} aria-hidden="true">{S.map((s, x) => <i key={x} style={{ flexGrow: Math.min(s.b, REST) - s.a }} />)}</div>
    {line && !done && <div key={i} className={'rl-cap w' + line.who}><b>{NAMES[line.who]}</b><p aria-live="off">{line.text.split(' ').map((w, k) => {
      // the whole line is laid out from the start; words light up as they are said
      const at = pos; pos += w.length + 1;
      return <span key={k} className={n >= at + w.length ? 'said' : n > at ? 'now' : ''}>{w}{' '}</span>;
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
