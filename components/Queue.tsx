'use client';
import { useEffect, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuRefreshCw, LuSearch, LuCircleCheck, LuHand } from 'react-icons/lu';
import { AR, num, when, iso } from '@/lib/db';
import HumanQueue, { elapsed, clock, type QRow } from './HumanQueue';

type Props = {
  rows: QRow[]; mine: string; save: (ref: string) => void; at: number; busy: boolean; refresh: () => void;
  find: (e: React.FormEvent<HTMLFormElement>) => void; miss: string; clearMiss: () => void; ask: (text: string) => string;
};

function StatusPill({ status }: { status: string }) {
  return <span className="status-badge" data-status={status}><i aria-hidden="true" />{AR[status] ?? status}</span>;
}

// The live public queue: a human scene driven entirely by real `public_queue` rows, plus your own turn card and the full ordered list.
export default function Queue({ rows, mine, save, at, busy, refresh, find, miss, clearMiss, ask }: Props) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);

  const waiting = rows
    .filter(r => r.turn != null && !['ready', 'delivered', 'cancelled'].includes(r.status))
    .sort((a, b) => Number(a.turn) - Number(b.turn));
  const ready = rows.filter(r => r.turn == null && !['delivered', 'cancelled'].includes(r.status));
  const me = rows.find(r => r.ref === mine);
  const waited = waiting.find(r => r.ref === mine);
  const ahead = waited ? waiting.filter(r => Number(r.turn) < Number(waited.turn)).length : 0;

  const waText = (r: QRow) => {
    const base = `بخصوص جهازي ${iso(r.device)} إيصال ${num(r)}: `;
    if (r.status === 'awaiting_approval') return base + 'عايز أرد على السعر.';
    if (r.status === 'ready') return base + 'جاي أستلمه.';
    return base + 'عايز أعرف آخر التطورات.';
  };

  return <div className="qx">
    <header className="qx-head">
      <div>
        <small className="eyebrow">الطابور المباشر</small>
        <h1>دورك</h1>
        <p>دوس على شخصيتك في الطابور أو اكتب رقم الإيصال، وشوف مكانك الحقيقي.</p>
      </div>
      <button type="button" className="btn btn-sm qx-refresh" onClick={refresh} disabled={busy} aria-label="تحديث الطابور">
        <LuRefreshCw className={busy ? 'spin' : ''} aria-hidden="true" />
        {at ? `آخر تحديث ${clock(at)}` : 'تحديث'}
      </button>
    </header>

    <div className="qx-layout">
      <section className="card qx-scene-card" aria-label="الطابور البشري">
        <header className="qx-scene-head">
          <div className="qx-counts">
            <span><b>{waiting.length}</b> في الدور</span>
            {ready.length > 0 && <span><b>{ready.length}</b> جاهز للاستلام</span>}
          </div>
          <span className="qx-live"><i aria-hidden="true" />بيتحدث لوحده</span>
        </header>
        {waiting.length
          ? <HumanQueue waiting={waiting} mine={mine} onPick={ref => save(ref === mine ? '' : ref)} />
          : <div className="qx-empty">
            <span className="zero-ic"><LuCircleCheck aria-hidden="true" /></span>
            <h2>الطابور فاضي دلوقتي</h2>
            <p>مفيش أجهزة مستنية في الدور. لو استلمت جهازك هتلاقيه في قايمة «جاهزة للاستلام» تحت.</p>
          </div>}
        {waiting.length > 0 && <p className="qx-hint"><LuHand aria-hidden="true" />{mine ? 'دوس على شخصية تانية لو عايز تغيّر الجهاز المتابع.' : 'دوس على شخصيتك عشان نثبّتها لك في الطابور.'}</p>}
      </section>

      <aside className="qx-side" aria-label="تفاصيل دورك">
        {waited ? <section className="card qx-me" data-status={waited.status} aria-live="polite">
          <header className="qx-me-h">
            <div><small>جهازك في الدور</small><b><bdi>{waited.device}</bdi></b><span>إيصال <bdi>{num(waited)}</bdi></span></div>
            <StatusPill status={waited.status} />
          </header>
          <div className="qx-rank">
            <div className="qx-rank-n"><small>دورك</small><strong>{waited.turn}</strong><span>من {waiting.length}</span></div>
            <div className="qx-ahead">
              <b>{ahead === 0 ? 'أنت الجاي!' : `${ahead} ${ahead === 1 ? 'جهاز' : 'أجهزة'} قدامك`}</b>
              <small>{ahead === 0 ? 'استعد، الدور هيكون عليك في أي لحظة.' : 'الترتيب بيتحدّث مع كل تحديث للصفحة.'}</small>
            </div>
          </div>
          <dl className="qx-facts">
            <div><dt>وقت الاستلام</dt><dd><bdi>{when(waited.received_at)}</bdi></dd></div>
            <div><dt>عدّى على استلامه</dt><dd>{elapsed(now - Date.parse(waited.received_at))}</dd></div>
            <div><dt>الحالة الحالية</dt><dd><StatusPill status={waited.status} /></dd></div>
            <div className="wide"><dt>آخر تحديث</dt><dd>{waited.work ? waited.work : <span className="muted">لسه مفيش تحديث عام للجهاز.</span>}</dd></div>
          </dl>
          <div className="qx-me-actions">
            <a className="btn btn-primary" href={ask(waText(waited))} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true" />{waited.status === 'awaiting_approval' ? 'رد على السعر' : 'اسأل عن جهازك'}</a>
            <button type="button" className="btn btn-ghost" onClick={() => save('')}>إلغاء التحديد</button>
          </div>
        </section>
        : me ? <section className="card qx-me qx-ready" data-status="ready" aria-live="polite">
          <StatusPill status="ready" />
          <h2>جهازك جاهز للاستلام</h2>
          <p className="qx-ready-dev"><b><bdi>{me.device}</bdi></b><span>إيصال <bdi>{num(me)}</bdi></span></p>
          <p>خلصنا التصليح والاختبار. تعالى استلمه في المحل في أي وقت.</p>
          <dl className="qx-facts">
            <div><dt>وقت الاستلام</dt><dd><bdi>{when(me.received_at)}</bdi></dd></div>
            <div><dt>عدّى على استلامه</dt><dd>{elapsed(now - Date.parse(me.received_at))}</dd></div>
            {me.work && <div className="wide"><dt>آخر تحديث</dt><dd>{me.work}</dd></div>}
          </dl>
          <div className="qx-me-actions">
            <a className="btn btn-primary" href={ask(waText(me))} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true" />بلّغنا إنك جاي</a>
            <button type="button" className="btn btn-ghost" onClick={() => save('')}>إلغاء التحديد</button>
          </div>
        </section>
        : <section className="card qx-find">
          <span className="zero-ic"><LuSearch aria-hidden="true" /></span>
          <h2>مين جهازك في الطابور؟</h2>
          <p>اكتب رقم الإيصال، أو دوس على شخصيتك في الطابور.</p>
          <form onSubmit={find} className="qx-find-form">
            <label className="sr-only" htmlFor="qx-n">رقم الإيصال</label>
            <input id="qx-n" name="n" inputMode="numeric" autoComplete="off" required placeholder="رقم الإيصال" onChange={clearMiss} />
            <button type="submit" className="btn btn-primary">اعرض دوري</button>
          </form>
          {miss && <p role="alert" className="qx-miss">مفيش جهاز برقم <bdi>{miss}</bdi> في الطابور دلوقتي. راجع الإيصال أو <a href={ask('عايز أتأكد من رقم إيصال جهازي.')} target="_blank" rel="noreferrer">كلمنا على واتساب</a>.</p>}
          <small>رقم الإيصال هو الرقم المطبوع على ورقة الاستلام.</small>
        </section>}
      </aside>
    </div>

    <div className="qx-lists">
      {waiting.length > 0 && <section className="card qx-list-card">
        <h2>الطابور بالترتيب <small>({waiting.length})</small></h2>
        <ul className="qx-list">
          {waiting.map(r => <li key={r.ref}>
            <button type="button" className={'qx-row' + (r.ref === mine ? ' mine' : '')} aria-pressed={r.ref === mine} onClick={() => save(r.ref === mine ? '' : r.ref)}>
              <span className="qx-no num">{r.turn}</span>
              <span className="qx-info"><b><bdi>{r.device}</bdi></b><small>إيصال <bdi>{num(r)}</bdi>{r.work ? <> · {r.work}</> : null}</small></span>
              <span className="qx-row-end"><StatusPill status={r.status} />{r.ref === mine && <em className="qx-you">جهازك</em>}</span>
            </button>
          </li>)}
        </ul>
      </section>}
      {ready.length > 0 && <section className="card qx-list-card">
        <h2>جاهزة للاستلام <small>({ready.length})</small></h2>
        <ul className="qx-list">
          {ready.map(r => <li key={r.ref}>
            <button type="button" className={'qx-row ready' + (r.ref === mine ? ' mine' : '')} aria-pressed={r.ref === mine} onClick={() => save(r.ref === mine ? '' : r.ref)}>
              <span className="qx-no ok"><LuCircleCheck aria-hidden="true" /></span>
              <span className="qx-info"><b><bdi>{r.device}</bdi></b><small>إيصال <bdi>{num(r)}</bdi></small></span>
              <span className="qx-row-end"><StatusPill status={r.status} />{r.ref === mine && <em className="qx-you">جهازك</em>}</span>
            </button>
          </li>)}
        </ul>
      </section>}
      {!rows.length && <div className="card qx-empty qx-empty-all">
        <span className="zero-ic"><LuCircleCheck aria-hidden="true" /></span>
        <h2>مفيش أجهزة في المحل دلوقتي</h2>
        <p>أول ما نستلم جهازك هيظهر هنا بهدفه الحقيقي. تقدر تحجز ميعاد أو تسألنا على واتساب في أي وقت.</p>
      </div>}
    </div>
  </div>;
}
