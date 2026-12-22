'use client';
import { useCallback, useEffect, useState } from 'react';
import { db } from '@/lib/db';
import { PageHero } from '@/components/ui';
import { LuTag } from 'react-icons/lu';

const STATUS: Record<string, string> = { new: 'جديد', confirmed: 'متأكد', done: 'تم', cancelled: 'ملغي' };

export default function Manage() {
  const [d, setD] = useState<{ b: any[]; r: any[]; here: boolean }>({ b: [], r: [], here: false }), [err, setErr] = useState('');
  const load = useCallback(async () => {
    const [b, r] = await Promise.all(['bookings', 'reviews'].map(t => db.from(t).select('*').order('id', { ascending: false }).limit(100)));
    const board = await db.rpc('booking_board');
    if (b.error || r.error || board.error) setErr('مقدرناش نحمّل. اتأكد إن ملفات 017 و018 اتشغّلت في Supabase.');
    setD({ b: b.data || [], r: r.data || [], here: !!(board.data as any)?.present });
  }, []);
  useEffect(() => { load(); }, [load]);
  const run = async (q: PromiseLike<{ error: any }>) => { const { error } = await q; setErr(error ? 'التعديل متحفظش.' : ''); load(); };
  return <div className="sp tools"><PageHero plain icon={LuTag} title="الحجوزات والتقييمات" sub="أكد المواعيد ووافق على الآراء."/><p role="alert">{err}</p>
    <button type="button" className="t-btn" aria-pressed={d.here} onClick={() => run(db.rpc('set_presence', { p_here: !d.here }))}>{d.here ? 'أنا في المحل ✓ (دوس لما تمشي)' : 'أنا وصلت المحل'}</button>
    <section><h2>الحجوزات</h2>{!d.b.length && <p>مفيش حجوزات.</p>}{d.b.map(b => <div key={b.id}><p><b>{b.name}</b> <a href={'tel:' + b.phone}>{b.phone}</a><br/>{b.device} {b.issue}<br/><bdi>{b.day}</bdi>، <bdi>{b.slot}</bdi></p>
      <select aria-label="الحالة" value={b.status} onChange={e => run(db.from('bookings').update({ status: e.target.value }).eq('id', b.id))}>{Object.entries(STATUS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>)}</section>
    <section><h2>التقييمات</h2>{d.r.map(r => <div key={r.id}><p><b>{r.name}</b> {'★'.repeat(r.stars)}<br/>{r.body}</p><div className="row">
      <button className="t-btn" onClick={() => run(db.from('reviews').update({ approved: !r.approved }).eq('id', r.id))}>{r.approved ? 'اخفيه' : 'وافق وانشره'}</button></div></div>)}</section>
  </div>;
}
