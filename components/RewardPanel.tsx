'use client';
import { useEffect, useRef, useState } from 'react';
import { db, money, useSoft } from '@/lib/db';

/** Ticket sidebar: use the customer's reward balance as a discount (two taps, recorded as a new approved price version). */
export default function RewardPanel({ t, q, inv, act, busy }: { t: any; q: any; inv: any; act: (x: PromiseLike<any>) => Promise<any>; busy: boolean }) {
  const [bal, reload] = useSoft(() => db.rpc('reward_balance', { p_customer: t.customer_id }), [t.customer_id, q?.version]);
  const max = Math.min(Number(typeof bal === 'number' || typeof bal === 'string' ? bal : 0), Number(q?.amount || 0));
  const [amt, setAmt] = useState(''), [sure, setSure] = useState(false), key = useRef<string | null>(null);
  useEffect(() => { setAmt(max > 0 ? String(max) : ''); }, [max]);
  useEffect(() => { if (!sure) return; const id = setTimeout(() => setSure(false), 5000); return () => clearTimeout(id); }, [sure]);
  const usable = !inv && q?.status === 'approved' && !['delivered', 'cancelled'].includes(t.status);
  if (!usable || !(max > 0)) return null;
  const v = Math.round(Number(amt) * 100) / 100, ok = v > 0 && v <= max;
  return <section className="fin px-rwp" aria-label="مكافآت العميل"><h3>مكافآت العميل</h3>
    <p className="fin-pay">الرصيد <b><bdi>{money(bal)}</bdi></b> · السعر الحالي <b><bdi>{money(q.amount)}</bdi></b></p>
    <form className="fin-add" onSubmit={async e => { e.preventDefault(); if (!ok) return; if (!sure) return setSure(true);
      key.current ||= crypto.randomUUID(); if (await act(db.rpc('redeem_reward', { p_ticket: t.id, p_amount: v, p_key: key.current }))) { key.current = null; setSure(false); reload(); } }}>
      <input type="number" min="0.01" max={max} step="0.01" inputMode="decimal" value={amt} aria-label="قيمة الخصم من المكافآت" onChange={e => { setAmt(e.target.value); setSure(false); }} required/>
      <button disabled={busy || !ok}>{sure ? `تأكيد خصم ${money(v)}` : 'استخدم الرصيد كخصم'}</button></form>
    <small>الخصم بيتسجّل كسعر جديد موافق عليه وبيتحسب في الفاتورة والربح. مفيش رجوع فيه.</small></section>;
}
