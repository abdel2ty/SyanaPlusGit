'use client';
import Sub from '@/components/Sub';
import { LuCalendarCheck } from 'react-icons/lu';
import { useEffect, useState } from 'react';
import { db } from '@/lib/db';

const day = (add: number) => new Date(Date.now() + add * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const SLOTS = [['12-3', 'من 12 لـ 3'], ['3-6', 'من 3 لـ 6'], ['6-9', 'من 6 لـ 9']];

export default function Book() {
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle'), [err, setErr] = useState('');
  // computed in the browser: at build time these would freeze on the deploy date
  const [range, setRange] = useState({ min: '', max: '' });
  useEffect(() => setRange({ min: day(0), max: day(14) }), []);
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setState('busy'); setErr('');
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const { error } = await db.rpc('book_visit', { p_name: f.name, p_phone: f.phone, p_device: f.device, p_issue: f.issue, p_day: f.day, p_slot: f.slot });
    if (!error) return setState('done');
    setState('idle'); setErr(error.message.includes('too_many') ? 'وصلنا منك طلبات كتير، كلمنا على واتساب.' : 'الحجز متبعتش. راجع البيانات وجرّب تاني.');
  };
  return <Sub title="احجز ميعاد" sub="اختار اليوم والوقت اللي يناسبك." icon={LuCalendarCheck}>
    {state === 'done' ? <section role="status"><h2>طلبك وصل</h2><p>هنكلمك نأكد الميعاد.</p></section> :
    <section><form onSubmit={send} className="stack">
      <input name="name" placeholder="اسمك" aria-label="اسمك" required minLength={2} maxLength={60}/>
      <input name="phone" placeholder="رقم الموبايل" aria-label="رقم الموبايل" required inputMode="numeric" pattern="01[0125][0-9]{8}" maxLength={11} dir="ltr"/>
      <input name="device" placeholder="نوع الجهاز" aria-label="نوع الجهاز" required minLength={2} maxLength={60}/>
      <input name="issue" placeholder="المشكلة (اختياري)" aria-label="المشكلة" maxLength={300}/>
      <label>اليوم<input name="day" type="date" required min={range.min} max={range.max}/></label>
      <label>الوقت<select name="slot">{SLOTS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
      <button className="t-btn" disabled={state === 'busy'}>{state === 'busy' ? 'بنبعت…' : 'ابعت طلب الحجز'}</button>
      <p role="alert">{err}</p></form></section>}
  </Sub>;
}
