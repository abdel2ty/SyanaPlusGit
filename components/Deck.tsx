'use client';
import Link from 'next/link';
import { LuPointer } from 'react-icons/lu';
import { useEffect, useRef, useState } from 'react';
import { openWidget } from './Services';

const CARDS = [
  { tone: 'glass', kicker: 'الحجز', title: 'اختار معادك من الكاليندر', cta: 'احجز ميعاد', widget: 0 },
  { tone: 'glass', kicker: 'الفحص', title: 'اطمن على موبايلك بنفسك', cta: 'ابدأ الفحص', widget: 1 },
  { tone: 'glass', kicker: 'السعر', title: 'اعرف التكلفة قبل ما تيجي', cta: 'احسب السعر', href: '/estimate' },
];
// A stack of cards that turns over by itself; swipe or tap the dots to move it.
export default function Deck() {
  const [at, setAt] = useState(0), [gone, setGone] = useState(-1), [used, setUsed] = useState(false), x = useRef<number | null>(null);
  const show = (n: number) => { setGone(at); setAt((n + CARDS.length) % CARDS.length); };
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => { if (x.current === null && !document.hidden && !document.querySelector('dialog[open], .tour')) show(at + 1); else setAt(a => a); }, 4500);
    return () => clearTimeout(t);
  });
  return <div className="deck">
    <div className="deck-stage" onPointerDown={e => { x.current = e.clientX; }} onPointerCancel={() => { x.current = null; }}
      onPointerUp={e => { const d = x.current === null ? 0 : e.clientX - x.current; x.current = null; if (Math.abs(d) > 40) { setUsed(true); show(at + (d > 0 ? 1 : -1)); } }}>
      {CARDS.map((c, i) => { const pos = (i - at + CARDS.length) % CARDS.length;
        return <article key={c.kicker} className={`dc ${c.tone}${i === gone ? ' gone' : ''}`} data-pos={pos} inert={pos !== 0 ? true : undefined}>
          <small>{c.kicker}</small><h2>{c.title}</h2>
          {c.href ? <Link href={c.href}>{c.cta}</Link> : <button type="button" onClick={() => openWidget(c.widget!)}>{c.cta}</button>}</article>; })}
      {!used && <span className="deck-hand" aria-hidden="true"><LuPointer/><small>اسحب الكارت</small></span>}
    </div>
    <div className="deck-dots">{CARDS.map((c, i) => <button type="button" key={c.kicker} aria-label={c.kicker} aria-current={i === at} onClick={() => i !== at && show(i)}/>)}</div>
  </div>;
}
