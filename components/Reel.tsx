'use client';
import { useEffect, useRef, useState } from 'react';
import { LuPlay, LuPause, LuRotateCcw, LuHeart, LuMessageCircle, LuShare2 } from 'react-icons/lu';

// who: 0 customer, 1 technician. pose: 1 hand raised, 2 hand raised and open. 0 is idle.
const S = [
  { f: 'v12', a: 0, b: 3.55, who: 0, pose: 1, text: 'أنا مبقولش الشغل وحش ياسطى حامد.' },
  { f: 'v12', a: 3.55, b: 7.85, who: 0, pose: 2, text: 'لو أي حد في مصر هيعمل الشغل ده، بصراحة مش هياخد أكتر من 15 ألف جنيه.' },
  { f: 'v12', a: 7.85, b: 99, who: 1, pose: 1, text: 'وأنا مش أي صنايعي في مصر.' },
  { f: 'v3', a: 0, b: 99, who: 1, pose: 2, text: 'تقريبًا كده اللي دلّك على رضوان البرنس نسي يدلّك على سعره.' },
];
const MEME = ['لما الزبون يبدأ الفصال 🙂', 'وبيسعّر الشغلانة بنفسه 😐', 'الصنايعي: نعم؟! 😤', 'خلصت المناقشة 🔥'];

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
      <Bench />
      {[0, 1].map(w => <div key={w} className={'rl-ch c' + w + (line?.who === w && !done ? ' talk' : '')}>
        {[0, 1, 2].map(p => <img key={p} src={`/reel/${w ? 't' : 'c'}${p}.webp`} alt="" className={p === (line?.who === w && !done ? line.pose : 0) ? 'v' : ''} />)}
      </div>)}
    </div>
    <p key={'m' + i + done} className="rl-meme">{done ? 'رضوان البرنس مبيتفاصلش 👑' : i < 0 ? 'الزبون vs الصنايعي 🥊' : MEME[i]}</p>
    {line && !done && <p key={i} className="rl-cap"><b>{line.who ? 'الأسطى حامد' : 'الزبون'}</b>{line.text.split(' ').map((w, k) => <span key={k} style={{ animationDelay: k * 0.17 + 's' }}>{w} </span>)}</p>}
    <div className="rl-side" aria-hidden="true"><LuHeart /><LuMessageCircle /><LuShare2 /></div>
    <button type="button" className="rl-btn" onClick={toggle} aria-label={playing ? 'وقّف' : 'شغّل الريل'}>
      {!playing && <span>{done ? <LuRotateCcw /> : <LuPlay />}</span>}{playing && <LuPause className="rl-p" />}</button>
    <div className="rl-bar"><i ref={bar} /></div>
  </div>;
}

// The workbench, drawn after a real one: blue silicone mat, opened phone, back cover, screws, drivers.
function Bench() {
  return <svg className="rl-bg" viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="360" height="640" fill="#8d9296" /><rect y="250" width="360" height="390" fill="#14181c" />
    <g fill="#1d57c8"><rect x="135" y="190" width="100" height="62" rx="12" /><rect x="235" y="200" width="80" height="52" rx="6" /></g>
    <g stroke="#4a5158" strokeWidth="11" strokeLinecap="round"><path d="M150 195V100M170 195V108M190 195V104M210 195V112" /><path d="M255 205l8-105M278 205l14-90M298 205l20-75" stroke="#16191d" strokeWidth="7" /></g>
    <rect x="14" y="170" width="92" height="66" rx="8" fill="#eef0f2" /><rect x="24" y="196" width="42" height="24" fill="#0c2440" /><path d="M76 198h20M76 208h20M76 218h20" stroke="#e0443a" strokeWidth="4" />
    <path d="M14 290h332l34 350H-20z" fill="#1599d6" /><path d="M30 306h300l4 40H26z" fill="#0f7fb5" />
    <g transform="translate(20 420) rotate(-14)"><rect width="88" height="170" rx="14" fill="#23272c" /><g fill="#0a0c0e" stroke="#777" strokeWidth="3"><circle cx="24" cy="24" r="10" /><circle cx="24" cy="52" r="10" /><circle cx="24" cy="80" r="10" /></g></g>
    <g transform="translate(150 400) rotate(-24)"><rect width="118" height="232" rx="17" fill="#111417" stroke="#9aa1a8" strokeWidth="3" />
      <rect x="9" y="9" width="100" height="70" rx="6" fill="#14705f" /><g fill="#0a0c0e" stroke="#8b939b" strokeWidth="3"><circle cx="28" cy="28" r="11" /><circle cx="28" cy="57" r="11" /></g><path d="M50 18h46v24H50zM58 48h38v22H58z" fill="#d9cfa8" />
      <rect x="12" y="83" width="94" height="108" rx="4" fill="#e9ebec" /><rect x="22" y="112" width="44" height="48" rx="4" fill="#2147c9" /><rect x="74" y="76" width="24" height="134" fill="#5d646b" />
      <rect x="9" y="196" width="100" height="28" rx="5" fill="#14705f" /><path d="M46 76l8 18-10 10" stroke="#d99a2b" strokeWidth="7" fill="none" /></g>
    <path d="M268 372l66 74" stroke="#f39a1f" strokeWidth="7" strokeLinecap="round" />
    <g fill="#d7dde2">{[[120,470],[132,482],[112,490],[128,500],[292,500],[305,512],[285,522],[318,490]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" />)}</g>
    <rect width="360" height="640" fill="#04131f" opacity=".22" />
  </svg>;
}
