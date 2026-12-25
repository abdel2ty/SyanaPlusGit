'use client';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuX, LuSearch, LuTimer } from 'react-icons/lu';
import { AR, money, num, iso } from '@/lib/db';

type Props = {
  me: any; stage: number; miss: string; find: (e: React.FormEvent<HTMLFormElement>) => void;
  stop: () => void; clearMiss: () => void; ask: (t: string) => string; toQueue?: () => void;
};

// The customer's quick tracking card on the home tab: receipt lookup first, then a live summary of the device.
export default function Tracker({ me, stage, miss, find, stop, clearMiss, ask, toQueue }: Props) {
  if (!me) return <section className="trk trk-ask" aria-labelledby="trk-title">
    <div className="trk-ask-tx">
      <small className="eyebrow">متابعة الجهاز</small>
      <h2 id="trk-title">جهازك وصل لفين؟</h2>
      <p>اكتب رقم الإيصال اللي استلمته من المحل، وهنقولك المرحلة والدور والتكلفة.</p>
    </div>
    <form className="trk-find" onSubmit={find} role="search">
      <label className="sr-only" htmlFor="trk-n">رقم الإيصال</label>
      <div className="trk-input">
        <LuSearch aria-hidden="true" />
        <input id="trk-n" name="n" inputMode="numeric" autoComplete="off" required placeholder="اكتب رقم الإيصال" onChange={clearMiss} />
      </div>
      <button type="submit" className="btn btn-primary">اعرض الحالة</button>
    </form>
    {miss && <p role="alert" className="trk-miss">مفيش جهاز برقم <bdi>{miss}</bdi> في الدور. راجع الإيصال أو <a href={ask('عايز أتأكد من رقم إيصال جهازي.')} target="_blank" rel="noreferrer">كلمنا على واتساب</a>.</p>}
  </section>;

  const waiting = me.status === 'awaiting_approval', ready = me.status === 'ready';
  const done = ready ? 5 : Math.max(0, stage) + 1;
  const labels = ['استلام', waiting ? 'موافقة' : 'الدور', 'تصليح', 'تجربة', 'جاهز'];

  return <section className="trk trk-live" aria-live="polite" data-status={me.status}>
    <header className="trk-head">
      <div>
        <small className="eyebrow">إيصال رقم <bdi>{num(me)}</bdi></small>
        <h2><bdi>{me.device}</bdi></h2>
      </div>
      <button type="button" className="trk-stop" onClick={stop} aria-label="إلغاء متابعة الجهاز"><LuX aria-hidden="true" /></button>
    </header>

    <div className="trk-status">
      <span className="status-badge" data-status={me.status}><i aria-hidden="true" />{AR[me.status]}</span>
      <span className="trk-count">المرحلة {done} من 5</span>
    </div>
    <div className="gauge" aria-hidden="true">
      <svg viewBox="0 0 220 118">
        {Array.from({ length: 41 }, (_, i) => <line key={i} x1="12" y1="110" x2="34" y2="110" className={i <= done * 8 ? 'on' : ''} transform={`rotate(${i * 4.5} 110 110)`} />)}
      </svg>
      <p><b>{done * 20}%</b><span>من رحلة التصليح</span></p>
    </div>
    <ol className="trk-steps">{labels.map((n, i) => <li key={i} className={i < done ? 'on' : ''} aria-current={i === done - 1 ? 'step' : undefined}>{n}</li>)}</ol>

    <dl className="trk-facts">
      <div><dt>دورك</dt><dd>{me.turn ?? 'جاهز'}</dd></div>
      <div><dt>{waiting ? 'السعر المطلوب' : 'التكلفة'}</dt><dd>{me.price == null ? 'بعد الفحص' : <bdi>{money(me.price)}</bdi>}</dd></div>
    </dl>

    <div className="trk-actions">
      {toQueue && <button type="button" className="btn" onClick={toQueue}><LuTimer aria-hidden="true" />اعرف دورك في الطابور</button>}
      {(waiting || ready) && <a className="btn btn-primary" href={ask(`بخصوص جهازي ${iso(me.device)} إيصال ${num(me)}: ${waiting ? 'عايز أرد على السعر.' : 'جاي أستلمه.'}`)} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true" />{waiting ? 'رد على السعر' : 'بلّغنا إنك جاي'}</a>}
    </div>
  </section>;
}
