'use client';
import { useEffect, useRef, useState } from 'react';
import { LuPlay, LuPause, LuRotateCcw } from 'react-icons/lu';
import { syncFrom, type Cue } from '@/lib/voice';

// One continuous clip, public/sfx/reel.mp3: the two voice files joined with no gap (the second one starts at O).
// Every time below is in seconds of that single file. who: 0 customer, 1 technician. pose: 1 hand raised, 2 hand raised and open.
const O = 9.5;
const seg = (a: number, b: number, who: number, pose: number, text: string, cues: Cue[]) => ({ a, b, who, pose, text, sync: syncFrom(text, cues) });
const S = [
  seg(0, 3.55, 0, 1, 'أنا مبقولش الشغل وحش ياسطى حامد.', [{ t: [0.58, 2.71], text: 'أنا مبقولش الشغل وحش ياسطى' }, { t: [3.0, 3.2], text: 'حامد.' }]),
  seg(3.55, 7.85, 0, 2, 'لو أي حد في مصر هيعمل الشغل ده، بصراحة مش هياخد أكتر من 15 ألف جنيه.', [{ t: [3.87, 5.12], text: 'لو أي حد في مصر هيعمل الشغل ده،' }, { t: [5.33, 7.76], text: 'بصراحة مش هياخد أكتر من 15 ألف جنيه.' }]),
  seg(7.85, O, 1, 1, 'وأنا مش أي صنايعي في مصر.', [{ t: [7.99, 9.37], text: 'وأنا مش أي صنايعي في مصر.' }]),
  seg(O, 999, 1, 2, 'تقريبًا كده اللي دلّك على رضوان البرنس نسي يدلّك على سعره.', [{ t: [O + 0.11, O + 3.03], text: 'تقريبًا كده اللي دلّك على رضوان البرنس نسي يدلّك على سعره.' }]),
];
type Seg = (typeof S)[number];

// How many characters of the line the voice has reached at time t: the text is typed along with the speech.
const typed = (s: Seg, t: number) => {
  const m = s.sync, r = t <= m[0][0] ? m[0][1] : t >= m[m.length - 1][0] ? m[m.length - 1][1]
    : (() => { for (let j = 1; j < m.length; j++) if (t < m[j][0]) return m[j - 1][1] + (m[j][1] - m[j - 1][1]) * ((t - m[j - 1][0]) / (m[j][0] - m[j - 1][0] || 1)); return 1; })();
  return Math.round(r * s.text.length);
};

export default function Reel() {
  const au = useRef<HTMLAudioElement>(null), box = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(-1), [n, setN] = useState(0), [playing, setPlaying] = useState(false), [done, setDone] = useState(false);
  const toggle = () => {
    const a = au.current!;
    if (playing) return a.pause();
    if (done || a.ended) { a.currentTime = 0; setDone(false); setI(-1); setN(0); }
    a.play().catch(() => setPlaying(false));
  };
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick); const a = au.current; if (!a || a.paused) return;
      const t = a.currentTime, k = S.findIndex(s => t >= s.a && t < s.b);
      if (k >= 0) { setI(k); setN(typed(S[k], t)); }
    };
    tick();
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) au.current?.pause(); }, { threshold: 0.25 });
    if (box.current) io.observe(box.current);
    return () => { cancelAnimationFrame(raf); io.disconnect(); au.current?.pause(); };
  }, []);
  const line = i >= 0 && !done ? S[i] : null;
  let pos = 0;

  return <div ref={box} className={'rl' + (line ? ' s' + line.who : '') + (done ? ' done' : '') + (playing ? ' on' : '')}>
    <audio ref={au} preload="auto" src="/sfx/reel.mp3" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setDone(true); setPlaying(false); setI(-1); }} />
    <div className="rl-cam"><div className="rl-h1"><div className="rl-h2">
      <img className="rl-bg" src="/reel/bg.jpg" alt="" draggable={false} />
      {[0, 1].map(w => <div key={w} className={'rl-ch c' + w + (line?.who === w ? ' talk' : '')}>
        {[0, 1, 2].map(p => <img key={p} src={`/reel/${w ? 't' : 'c'}${p}.webp`} alt="" className={p === (line?.who === w ? line.pose : 0) ? 'v' : ''} />)}
      </div>)}
    </div></div></div>
    {line && <p key={i} className="rl-cap" aria-live="off">{line.text.split(' ').map((w, k) => {
      const at = pos; pos += w.length + 1; const v = Math.max(0, Math.min(w.length, n - at));
      return <span key={k}>{w.slice(0, v)}<span className="h">{w.slice(v)}</span>{' '}</span>;
    })}</p>}
    <button type="button" className="rl-btn" onClick={toggle} aria-label={playing ? 'وقّف' : 'شغّل الفيديو'}>
      {!playing && <span>{done ? <LuRotateCcw /> : <LuPlay />}</span>}{playing && <LuPause className="rl-p" />}</button>
  </div>;
}
