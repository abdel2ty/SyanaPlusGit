'use client';
import { useRef, useState } from 'react';
import { LuX } from 'react-icons/lu';
import { db, values, money } from '@/lib/db';
import { split, costLines } from '@/lib/money';

/** السعر = القطعة + الربح، والربح = نصيبي + نصيب المحل. نفس الشكل في عرض السعر وصفحة الجهاز واللوحة. */
export function Breakdown({ price, cost, pct, locked = false }: { price: number; cost: number; pct: number; locked?: boolean }) {
  const s = split(price, cost, pct);
  return <div className={'bk' + (s.loss ? ' loss' : '')}>
    <div className="bk-r"><span>السعر للعميل</span><b><bdi>{money(s.price)}</bdi></b></div>
    <div className="bk-r minus"><span>تمن القطعة / التكلفة</span><b><bdi>− {money(s.cost)}</bdi></b></div>
    <div className="bk-r total"><span>{s.loss ? 'خسارة' : 'الربح'}</span><b><bdi>{money(s.profit)}</bdi></b></div>
    <div className="bk-r mine"><span>نصيبي ({s.pct}%)</span><b><bdi>{money(s.mine)}</bdi></b></div>
    <div className="bk-r shop"><span>نصيب المحل ({Math.round((100 - s.pct) * 100) / 100}%)</span><b><bdi>{money(s.shop)}</bdi></b></div>
    {s.loss && <p className="bk-warn">التكلفة أكبر من السعر، الجهاز ده هيتسجل خسارة.</p>}
    {locked && <small className="bk-lock">الفاتورة اتقفلت، الأرقام دي نهائية.</small>}
  </div>;
}

/** عرض السعر: السعر + تمن القطعة، وتحتهم الربح ونصيبك لحظة بلحظة. */
export function QuoteForm({ label, pct, existingCost = 0, onSubmit, busy }: { label: string; pct: number; existingCost?: number; busy: boolean;
  onSubmit: (v: { amount: string; cost: number; costName: string }) => void | Promise<any> }) {
  const [price, setPrice] = useState(''), [cost, setCost] = useState('');
  const p = Number(price) || 0, c = Number(cost) || 0;
  return <form className="quote" onSubmit={e => { e.preventDefault(); const v = values(e); onSubmit({ amount: v.amount, cost: Number(v.cost) || 0, costName: (v.costName || '').trim() || 'قطعة غيار' }); }}>
    <label>السعر النهائي للعميل<input name="amount" type="number" min="0" step="0.01" inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} required /></label>
    <label>تمن القطعة عليك (لو فيه)<input name="cost" type="number" min="0" step="0.01" inputMode="decimal" value={cost} onChange={e => setCost(e.target.value)} placeholder="0" /></label>
    {c > 0 && <label>اسم القطعة<input name="costName" placeholder="مثال: شاشة" /></label>}
    {p > 0 && <Breakdown price={p} cost={existingCost + c} pct={pct} />}
    <button disabled={busy}>{label}</button>
  </form>;
}

/** حسابات الجهاز: كل سطر تكلفة ظاهر، وإضافة تكلفة، وتقسيم الربح. */
export default function Finance({ t, q, inv, moves, costs, paid, left, act, busy }: any) {
  const key = useRef<string | null>(null);
  const { lines, sum } = costLines(moves, costs);
  const price = inv ? Number(inv.revenue) : q ? Number(q.amount) : null;
  const cost = inv ? Number(inv.direct_cost) : sum;
  const pct = inv ? Number(inv.technician_pct) : Number(t.technician_pct);
  return <section className="fin">
    <h3>حسابات الجهاز</h3>
    {price == null ? <p className="fin-empty">لسه مفيش سعر. اكتب السعر وتمن القطعة وهتشوف نصيبك هنا.</p> : <>
      {q && !inv && q.status !== 'approved' && <small className="fin-note">السعر لسه مستني موافقة العميل.</small>}
      <Breakdown price={price} cost={cost} pct={pct} locked={!!inv} /></>}

    <h4>التكاليف المسجلة</h4>
    {!lines.length && <p className="fin-empty">مفيش تكاليف. لو اشتريت قطعة لازم تسجلها وإلا هتتحسب كأنها ربح.</p>}
    {lines.map((l: any) => <div className="fin-line" key={l.id}><span><bdi>{l.label}</bdi><em>{l.src}</em></span><b><bdi>{money(l.amount)}</bdi></b>
      {l.removable && !inv && <button type="button" className="fin-x" disabled={busy} aria-label="إلغاء التكلفة دي" onClick={() => act(db.rpc('remove_ticket_cost', { p_cost: l.id, p_key: crypto.randomUUID() }))}><LuX aria-hidden="true" /></button>}</div>)}
    {!inv && <form className="fin-add" onSubmit={async e => { const f = e.currentTarget, v = values(e); key.current ||= crypto.randomUUID();
      if (await act(db.rpc('add_ticket_cost', { p_ticket: t.id, p_description: v.d, p_amount: Number(v.a), p_key: key.current }))) { key.current = null; f.reset(); } }}>
      <input name="d" placeholder="اسم القطعة أو المصروف" required /><input name="a" type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="التكلفة" required /><button disabled={busy}>إضافة تكلفة</button></form>}

    <h4>التحصيل</h4>
    <p className="fin-pay">مدفوع <b><bdi>{money(paid)}</bdi></b>{left != null && <> · متبقي على العميل <b><bdi>{money(left)}</bdi></b></>}</p>
  </section>;
}
