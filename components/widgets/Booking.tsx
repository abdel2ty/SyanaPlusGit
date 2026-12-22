'use client';
import { useCallback, useEffect, useState } from 'react';
import { db } from '@/lib/db';

const iso = (add: number) => new Date(Date.now() + add * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const nowHour = () => Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Africa/Cairo' }).format());
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + 'T12:00:00Z').toLocaleDateString('ar-EG', { ...o, timeZone: 'UTC' });
const label = (h: number) => `${h % 12 || 12} ${h < 12 ? 'ص' : h < 18 ? 'م' : 'بليل'}`;
type Board = { open: number; close: number; present: boolean; working: number; taken: string[] };

export default function Booking() {
  const [board, setBoard] = useState<Board | null>(null), [day, setDay] = useState(''), [hour, setHour] = useState<number | null>(null);
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState('');
  const load = useCallback(() => db.rpc('booking_board').then(({ data, error }) => { if (error || !data) setMsg('مقدرناش نجيب المواعيد، كلمنا على واتساب.'); else setBoard(data as Board); }), []);
  // refreshes by itself so arriving at the shop or finishing a repair shows up
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);
  if (done) return <section role="status"><h2>طلبك وصل ✓</h2><p>{done}. هنكلمك نأكد.</p></section>;
  if (!board) return <p role="status">{msg || 'بنشوف المواعيد…'}</p>;

  const hours = (d: string) => Array.from({ length: Math.max(0, board.close - board.open) }, (_, i) => board.open + i)
    .filter(h => !(d === iso(0) && (!board.present || h <= nowHour())));
  const taken = (d: string, h: number) => board.taken.includes(`${d} ${String(h).padStart(2, '0')}:00`);
  const likelyBusy = (h: number) => day === iso(0) && board.working > 0 && h <= nowHour() + Math.min(board.working, 3);
  const days = Array.from({ length: 14 }, (_, i) => iso(i)), pad = new Date(days[0] + 'T12:00:00Z').getUTCDay();
  const best = days.flatMap(d => hours(d).map(h => [d, h] as const)).find(([d, h]) => !taken(d, h) && !(d === iso(0) && board.working > 0));

  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (hour === null) return; setBusy(true); setMsg('');
    const f = new FormData(e.currentTarget);
    const { error } = await db.rpc('book_visit', { p_name: f.get('name'), p_phone: f.get('phone'), p_device: f.get('device'), p_issue: f.get('issue'), p_day: day, p_slot: String(hour).padStart(2, '0') + ':00' });
    setBusy(false);
    if (!error) return setDone(`${fmt(day, { weekday: 'long', day: 'numeric', month: 'long' })} الساعة ${label(hour)}`);
    setMsg(error.message.includes('taken') ? 'المعاد ده اتحجز حالًا، اختار غيره.' : error.message.includes('too_many') ? 'وصلنا منك طلبات كتير، كلمنا على واتساب.' : 'الحجز متبعتش، راجع البيانات.'); setHour(null); load();
  };
  return <>
    <p className="bk-live"><i className={!board.present ? 'off' : board.working ? 'work' : ''}/>{!board.present ? 'لسه مش في المحل، مواعيد النهارده هتظهر أول ما نوصل' : board.working ? `في المحل وشغال على ${board.working} جهاز` : 'في المحل وفاضي دلوقتي'}</p>
    {best && <button type="button" className="t-btn" onClick={() => { setDay(best[0]); setHour(best[1]); }}>أقرب معاد مناسب: {fmt(best[0], { weekday: 'long' })} {label(best[1])}</button>}
    <section><div className="bk-cal">{['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'].map(w => <small key={w}>{w}</small>)}{Array.from({ length: pad }, (_, i) => <span key={i}/>)}
      {days.map(d => { const free = hours(d).filter(h => !taken(d, h)).length; return <button type="button" key={d} disabled={!free} aria-pressed={d === day} aria-label={`${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}، ${free} مواعيد`} onClick={() => { setDay(d); setHour(null); }}>{fmt(d, { day: 'numeric' })}<i className={free > 3 ? '' : 'few'}/></button>; })}</div></section>
    {day && <section><h2>{fmt(day, { weekday: 'long', day: 'numeric', month: 'long' })}</h2><div className="bk-hours">{hours(day).map(h => <button type="button" key={h} className="t-btn" disabled={taken(day, h)} aria-pressed={h === hour} onClick={() => setHour(h)}>{label(h)}<small>{taken(day, h) ? 'محجوز' : likelyBusy(h) ? 'غالبًا مشغول' : 'متاح'}</small></button>)}</div></section>}
    {hour !== null && <section><form onSubmit={send} className="stack">
      {likelyBusy(hour) && <p>في المعاد ده ممكن تستنى شوية.</p>}
      <input name="name" placeholder="اسمك" aria-label="اسمك" required minLength={2} maxLength={60}/>
      <input name="phone" placeholder="رقم الموبايل" aria-label="رقم الموبايل" required inputMode="numeric" pattern="01[0125][0-9]{8}" maxLength={11} dir="ltr"/>
      <input name="device" placeholder="نوع الجهاز" aria-label="نوع الجهاز" required minLength={2} maxLength={60}/>
      <input name="issue" placeholder="المشكلة (اختياري)" aria-label="المشكلة" maxLength={300}/>
      <button className="t-btn" disabled={busy}>{busy ? 'بنبعت…' : 'أكد الحجز'}</button></form></section>}
    <p role="alert">{msg}</p>
  </>;
}
