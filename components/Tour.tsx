'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { LuSparkles } from 'react-icons/lu';

// [tab index, section, targets (first one found wins), title, text]
const STEPS: [number, string, string, string, string][] = [
  [0, 'الرئيسية', '[data-tour=services]', 'كل حاجة من هنا', 'احجز ميعاد أو افحص موبايلك، وشوف إحنا في المحل دلوقتي ولا لأ.'],
  [0, 'الرئيسية', '[data-tour=track]', 'تابع جهازك', 'اكتب رقم الإيصال وهتشوف المرحلة ودورك والتكلفة، والصفحة بتتحدث لوحدها.'],
  [0, 'الرئيسية', '[data-tour=lab]', 'موبايلك من جوه', 'من هنا تفتح المجسم الثري دي وتعرف كل قطعة وظيفتها إيه.'],
  [0, 'الرئيسية', '[data-tour=more]', 'أقسام الموقع', 'عدد الأجهزة في الدور، حساب السعر، أعمالنا، والعنوان.'],
  [0, 'الرئيسية', '[data-tour=chips]', 'عطلك إيه؟', 'اختار العطل اللي عندك وهتلاقي شرح ليه.'],
  [1, 'دورك', '.qx-side|.qx', 'مكانك في الدور', 'ضيف رقم إيصالك وهتعرف قدامك كام جهاز.'],
  [1, 'دورك', '.qx-main|.qx', 'الأجهزة اللي في الدور', 'القايمة دي بتوريك الأجهزة بالترتيب ومرحلة كل واحد.'],
  [2, 'الصيانة', '.c-dev', 'نوع جهازك', 'اكتب نوعه عشان يتضاف لوحده في رسالة الواتساب.'],
  [2, 'الصيانة', '.c-mat', 'المجسم الثري دي', 'لف الموبايل ودوس على أي قطعة عشان تعرف وظيفتها وأعطالها.'],
  [2, 'الصيانة', '.c-tiles', 'أنواع الأعطال', 'دوس على العطل وشوف إيه اللي بيحصل جوه جهازك.'],
  [3, 'أعمالنا', '.wk-grid|.wk-head', 'قبل وبعد', 'دوس على أي جهاز وقارن حالته قبل التصليح وبعده.'],
  [4, 'التواصل', '.wa-cta', 'كلمنا على طول', 'دوسة واحدة تفتح محادثة واتساب مع المحل.'],
  [4, 'التواصل', '.card.quick', 'رسايل جاهزة', 'اختار رسالة جاهزة بدل ما تكتب من الأول.'],
  [0, 'الرئيسية', '.cust-side|.cust-bottom', 'التنقل', 'من هنا تروح لأي قسم في أي وقت: الرئيسية، دورك، الصيانة، أعمالنا، والتواصل. كده خلصنا.'],
];
const tabBtn = (i: number) => document.querySelector<HTMLButtonElement>(`[data-tabnav="${['home', 'queue', 'faults', 'work', 'help'][i]}"]`);

// A guided walk through every section: runs once for a new visitor, and again from the button on the home page.
// It lives outside the tabs, so it stays mounted while it switches between them.
export default function Tour() {
  const [at, setAt] = useState<number | null>(null), [box, setBox] = useState<{ top: number; left: number; width: number; height: number; low: boolean } | null>(null);
  const [leaving, setLeaving] = useState(false), card = useRef<HTMLDivElement>(null), [h, setH] = useState(230);
  useEffect(() => { if (card.current && card.current.offsetHeight !== h) setH(card.current.offsetHeight); });
  // fade out first, then unmount and go home
  const end = () => { if (leaving) return; setLeaving(true); setTimeout(close, 320); };
  const close = () => { setLeaving(false); setAt(null); setBox(null); try { localStorage.setItem('tourDone', '1'); } catch {} tabBtn(0)?.click(); scrollTo(0, 0); };
  // pauses the 3D render loop while the tour is on screen
  useEffect(() => { document.documentElement.style.overflow = at !== null ? 'hidden' : ''; return () => { document.documentElement.style.overflow = ''; }; }, [at]);
  useEffect(() => { document.documentElement.classList.toggle('touring', at !== null); return () => document.documentElement.classList.remove('touring'); }, [at]);
  useEffect(() => {
    let id: any;
    const first = () => { try { if (localStorage.getItem('tourDone')) return; } catch { return; }
      if (document.querySelector('.intro,.ix')) id = setTimeout(first, 1000); else setAt(-1); };
    id = setTimeout(first, 900);
    const again = () => setAt(0); addEventListener('tour', again);
    return () => { clearTimeout(id); removeEventListener('tour', again); };
  }, []);
  useEffect(() => {
    if (at === null || at < 0) return;
    const [tab, , targets] = STEPS[at];
    if (tabBtn(tab)?.getAttribute('aria-current') !== 'page') tabBtn(tab)?.click();
    // the previous spotlight stays up until the next target is found, so it glides instead of blinking
    let tries = 0, scrolled = false, settled = 0, finalTop = 0;
    const measure = () => {
      let el: HTMLElement | null = null;
      for (const q of targets.split('|')) if ((el = document.querySelector<HTMLElement>(q))) break;
      // give a lazy section a moment; if it never shows (offline, say), point at its tab instead
      if (!el) { if (++tries < 15) return; el = tabBtn(tab) ?? null; }
      if (!el) return;
      const nav = !!el.closest('.cust-bottom, .cust-side, .tabs');
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!scrolled) { scrolled = true;
        const now = el.getBoundingClientRect().top, max = document.documentElement.scrollHeight - innerHeight;
        const to = nav ? scrollY : Math.max(0, Math.min(max, now + scrollY - 84));
        finalTop = now + scrollY - to; settled = performance.now() + (calm ? 0 : 700);
        if (!nav) window.scrollTo({ top: to, behavior: calm ? 'auto' : 'smooth' }); }
      const live = el.getBoundingClientRect(), r = { top: performance.now() < settled ? finalTop : live.top, left: live.left, width: live.width, height: live.height }, low = !nav && r.top > innerHeight * 0.45 && r.height < innerHeight * 0.45 ? true : nav;
      const height = low ? r.height : Math.min(r.height, Math.max(80, innerHeight - r.top - 250));
      const next = { top: r.top, left: r.left, width: r.width, height, low };
      setBox(b => b && b.top === next.top && b.height === next.height && b.left === next.left && b.width === next.width && b.low === low ? b : next);
    };
    const id = setInterval(measure, 150);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && end();
    addEventListener('keydown', key);
    return () => { clearInterval(id); removeEventListener('keydown', key); };
  }, [at]);
  if (at === -1) return createPortal(<div className="tour ask" role="dialog" aria-modal="true" aria-labelledby="tour-q">
    <div className="tour-card"><span className="tour-badge"><LuSparkles aria-hidden="true"/></span><b id="tour-q">أهلًا بيك في صيانة بلس</b><p>جولة سريعة تعرفك تعمل إيه من هنا، وتقدر توقفها في أي وقت.</p>
      <footer><button type="button" className="t-skip" onClick={end}>مش دلوقتي</button><button type="button" className="t-next" autoFocus onClick={() => setAt(0)}>يلا نبدأ</button></footer></div>
  </div>, document.body);
  if (at === null) return null;
  const [, section, , title, text] = STEPS[at], last = at === STEPS.length - 1;
  return createPortal(<div className={'tour run' + (leaving ? ' bye' : '')} role="dialog" aria-modal="true" aria-label={title}>
    {/* the dimming is four panels moved by transform only, so the GPU does the work instead of repainting a huge shadow */}
    {(() => { const t = box ? box.top - 6 : innerHeight / 2, l = box ? box.left - 6 : innerWidth / 2, w = box ? box.width + 12 : 0, hh = box ? box.height + 12 : 0, side = { transform: '' };
      return <><s className="shade" style={{ transform: `translate3d(0,calc(${t}px - 100vh),0)` }}/><s className="shade" style={{ transform: `translate3d(0,${t + hh}px,0)` }}/>
        <s className="shade side" style={{ ...side, transform: `translate3d(calc(${l}px - 100vw),${t}px,0) scaleY(${hh / 100})` }}/><s className="shade side" style={{ transform: `translate3d(${l + w}px,${t}px,0) scaleY(${hh / 100})` }}/>
        <i style={{ top: t, left: l, width: w, height: hh }}/></>; })()}
    <div ref={card} className="tour-card" style={{ top: box?.low ? 14 : `calc(100% - ${h + 14}px)`, bottom: 'auto' }}>
      <header><small>{section}</small><button type="button" className="t-skip" onClick={end}>تخطي</button></header>
      <div className="tour-text" key={at} aria-live="polite"><b>{title}</b><p>{text}</p></div>
      <div className="tour-dots" aria-label={`${at + 1} من ${STEPS.length}`} role="img">{STEPS.map((_, i) => <s key={i} className={i <= at ? 'on' : ''}/>)}</div>
      <footer>{at > 0 && <button type="button" className="t-prev" onClick={() => setAt(at - 1)}>السابق</button>}<button type="button" className="t-next" autoFocus onClick={() => last ? end() : setAt(at + 1)}>{last ? 'تمام' : 'التالي'}</button></footer>
    </div>
  </div>, document.body);
}
