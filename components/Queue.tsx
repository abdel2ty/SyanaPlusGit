import { LuListOrdered, LuCircleCheck, LuHand } from 'react-icons/lu';
import { AR, num } from '@/lib/db';
import { groupOf } from '@/lib/stages';
import { PageHero } from '@/components/ui';
// The whole queue, laid out like the home: a header, your own turn as a card, then the waiting and ready devices as cards.
export default function Queue({ rows, mine, save }: { rows: any[]; mine: string; save: (ref: string) => void; [k: string]: unknown }) {
  const me = rows.find(r => r.ref === mine);
  const waiting = rows.filter(r => r.turn != null).sort((a, b) => a.turn - b.turn), ready = rows.filter(r => r.turn == null);
  const list = (title: string, items: any[]) => !!items.length && <section className="card qx-sec" data-rv><h2>{title} <small>({items.length})</small></h2><ul>{items.map(r => { const g = groupOf(r.status);
    return <li key={r.ref}><button type="button" className={'qx-row' + (r.ref === mine ? ' mine' : '')} aria-pressed={r.ref === mine} onClick={() => save(r.ref === mine ? '' : r.ref)}>
      <span className="num">{r.turn ?? <LuCircleCheck aria-label="جاهز" />}</span>
      <span className="qx-t"><b><bdi>{r.device}</bdi></b><small>إيصال {num(r)}</small></span>
      <span className="chip" style={{ borderColor: g?.color }}><i style={{ background: g?.color }} />{AR[r.status]}</span></button></li>; })}</ul></section>;
  return <div className="qx">
    <PageHero icon={LuListOrdered} title="الطابور" sub="دوس على جهازك وشوف دورك.">
      <span className="phero-stat q-count"><b>{waiting.length}</b>في الدور</span>
      {ready.length > 0 && <span className="phero-stat"><b>{ready.length}</b>جاهز</span>}
    </PageHero>
    <div className="qx-grid">
      <div className="qx-side">{me
        ? <div className="card qx-me" data-rv aria-live="polite"><small>{me.turn != null ? 'دورك رقم' : 'جهازك'}</small><strong>{me.turn ?? 'جاهز'}</strong><p><bdi>{me.device}</bdi> · {AR[me.status]}</p></div>
        : <div className="card qx-hint" data-rv><LuHand aria-hidden="true" /><p>دوس على جهازك في القايمة عشان تعرف دورك.</p></div>}</div>
      <div className="qx-main">
        {!rows.length && <p className="card qx-empty" data-rv>مفيش أجهزة دلوقتي.</p>}
        {list('في الدور', waiting)}{list('جاهزة للاستلام', ready)}</div>
    </div>
  </div>;
}
