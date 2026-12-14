'use client';
import { useEffect, useRef, useState } from 'react';
import { LuPlay, LuPause, LuRotateCcw } from 'react-icons/lu';

// who: 0 customer, 1 technician. pose: 1 hand raised, 2 hand raised and open. 0 is idle.
const S = [
  { f: 'v12', a: 0, b: 3.55, who: 0, pose: 1, text: 'أنا مبقولش الشغل وحش ياسطى حامد.' },
  { f: 'v12', a: 3.55, b: 7.85, who: 0, pose: 2, text: 'لو أي حد في مصر هيعمل الشغل ده، بصراحة مش هياخد أكتر من 15 ألف جنيه.' },
  { f: 'v12', a: 7.85, b: 99, who: 1, pose: 1, text: 'وأنا مش أي صنايعي في مصر.' },
  { f: 'v3', a: 0, b: 99, who: 1, pose: 2, text: 'تقريبًا كده اللي دلّك على رضوان البرنس نسي يدلّك على سعره.' },
];
const TITLE = 'رضوان البرنس مبيتفاصلش';
const NAMES = ['الزبون', 'رضوان البرنس'];

export default function Reel() {
  const au = useRef<HTMLAudioElement>(null), box = useRef<HTMLDivElement>(null), bar = useRef<HTMLElement>(null);
  const [i, setI] = useState(-1), [playing, setPlaying] = useState(false), [done, setDone] = useState(false);
  const cur = useRef(0);
  const load = (k: number) => { const a = au.current!; cur.current = k; a.src = `/sfx/${S[k].f}.mp3`; a.play().catch(() => setPlaying(false)); };
  const toggle = () => {
    const a = au.current!;
    if (playing) return a.pause();
    if (i < 0 || done) { setDone(false); setI(0); load(0); } else a.play().catch(() => {});
  };
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick); const a = au.current; if (!a || a.paused) return;
      const f = S[cur.current].f, k = S.findIndex(s => s.f === f && a.currentTime >= s.a && a.currentTime < s.b);
      if (k >= 0) { cur.current = k; setI(k); }
      const part = (f === 'v12' ? 0 : 0.72) + (a.currentTime / (a.duration || 1)) * (f === 'v12' ? 0.72 : 0.28);
      bar.current?.style.setProperty('transform', `scaleX(${part})`);
    };
    tick();
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) au.current?.pause(); }, { threshold: 0.25 });
    if (box.current) io.observe(box.current);
    return () => { cancelAnimationFrame(raf); io.disconnect(); au.current?.pause(); };
  }, []);
  const ended = () => { if (S[cur.current].f === 'v12') { setI(3); load(3); } else { setDone(true); setPlaying(false); } };
  const line = i >= 0 ? S[i] : null;

  return <div ref={box} className={'rl' + (line ? ' s' + line.who : '') + (done ? ' done' : '') + (playing ? ' on' : '')}>
    <audio ref={au} preload="auto" src="/sfx/v12.mp3" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={ended} />
    <div className="rl-cam">
      <img className="rl-bg" src="/reel/bg.jpg" alt="" draggable={false} />
      {[0, 1].map(w => <div key={w} className={'rl-ch c' + w + (line?.who === w && !done ? ' talk' : '')}>
        {[0, 1, 2].map(p => <img key={p} src={`/reel/${w ? 't' : 'c'}${p}.webp`} alt="" className={p === (line?.who === w && !done ? line.pose : 0) ? 'v' : ''} />)}
      </div>)}
    </div>
    {i < 0 && !done && <p className="rl-title">{TITLE}</p>}
    {line && !done && <p key={i} className="rl-cap"><b>{NAMES[line.who]}</b>{line.text.split(' ').map((w, k) => <span key={k} style={{ animationDelay: k * 0.17 + 's' }}>{w} </span>)}</p>}
    <button type="button" className="rl-btn" onClick={toggle} aria-label={playing ? 'وقّف' : 'شغّل الريل'}>
      {!playing && <span>{done ? <LuRotateCcw /> : <LuPlay />}</span>}{playing && <LuPause className="rl-p" />}</button>
    <div className="rl-bar"><i ref={bar} /></div>
  </div>;
}
