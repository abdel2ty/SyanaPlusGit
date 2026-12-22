'use client';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuX, LuSearch } from 'react-icons/lu';
import { AR, money, num, iso } from '@/lib/db';

// The customer's whole tracking journey: ask for the receipt number, then follow the device.
export default function Tracker({ me, stage, miss, find, stop, clearMiss, ask }: { me: any; stage: number; miss: string; find: (e: React.FormEvent<HTMLFormElement>) => void; stop: () => void; clearMiss: () => void; ask: (t: string) => string }) {
  if (!me) return <section className="x-start">
    <h2>جهازك وصل لفين؟</h2>
    <form onSubmit={find}><input name="n" inputMode="numeric" autoComplete="off" required placeholder="رقم الإيصال" aria-label="رقم الإيصال" onChange={clearMiss}/><button aria-label="اعرض الحالة"><LuSearch aria-hidden="true"/></button></form>
    {miss && <p role="alert">مفيش جهاز برقم <bdi>{miss}</bdi> في الدور. راجع الإيصال أو كلمنا.</p>}
  </section>;
  const waiting = me.status === 'awaiting_approval', ready = me.status === 'ready';
  const done = ready ? 5 : Math.max(0, stage) + 1;
  return <section className="x-live" aria-live="polite">
    <header><div><b><bdi>{me.device}</bdi></b><small>إيصال {num(me)}</small></div><button type="button" onClick={stop} aria-label="إلغاء متابعة الجهاز"><LuX aria-hidden="true"/></button></header>
    <div className="x-ring" style={{ '--p': done * 20 } as React.CSSProperties}><div><small>{done} من 5</small><h1>{AR[me.status]}</h1></div></div>
    <ol className="x-steps">{['استلام', waiting ? 'موافقة' : 'الدور', 'تصليح', 'تجربة', 'جاهز'].map((n, i) => <li key={i} className={i < done ? 'on' : ''} aria-current={i === done - 1 ? 'step' : undefined}>{n}</li>)}</ol>
    <dl><div><dt>دورك</dt><dd>{me.turn ?? 'جاهز'}</dd></div><div><dt>{waiting ? 'السعر المطلوب' : 'التكلفة'}</dt><dd>{me.price == null ? 'بعد الفحص' : <bdi>{money(me.price)}</bdi>}</dd></div></dl>
    {(waiting || ready) && <a href={ask(`بخصوص جهازي ${iso(me.device)} إيصال ${num(me)}: ${waiting ? 'عايز أرد على السعر.' : 'جاي أستلمه.'}`)} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>{waiting ? 'رد على السعر' : 'بلّغنا إنك جاي'}</a>}
  </section>;
}
