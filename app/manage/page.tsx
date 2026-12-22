'use client';
import { useCallback, useEffect, useState } from 'react';
import { LuPhone } from 'react-icons/lu';
import { FaWhatsapp } from 'react-icons/fa6';
import { db, wa } from '@/lib/db';
import Stars from '@/components/widgets/Stars';

const STATUS: Record<string, string> = { new: 'جديد', confirmed: 'متأكد', done: 'تم', cancelled: 'ملغي' };

export default function Manage() {
  const [d, setD] = useState<{ b: any[]; r: any[]; here: boolean }>({ b: [], r: [], here: false }), [err, setErr] = useState(''), [tab, setTab] = useState(0), [all, setAll] = useState(false);
  const load = useCallback(async () => {
    const [b, r, board] = await Promise.all([db.from('bookings').select('*').order('day', { ascending: false }).order('slot').limit(200), db.from('reviews').select('*').order('id', { ascending: false }).limit(100), db.rpc('booking_board')]);
    if (b.error || r.error || board.error) setErr('مقدرناش نحمّل. اتأكد إن ملفات 017 و018 اتشغّلت في Supabase.');
    setD({ b: b.data || [], r: r.data || [], here: !!(board.data as any)?.present });
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  const run = async (q: PromiseLike<{ error: any }>) => { const { error } = await q; setErr(error ? 'التعديل متحفظش.' : ''); load(); };
  const open = d.b.filter(b => b.status === 'new' || b.status === 'confirmed'), list = (all ? d.b : [...open].reverse()), waiting = d.r.filter(r => !r.approved).length;
  const set = (id: number, status: string) => run(db.from('bookings').update({ status }).eq('id', id));

  return <div className="mg">
    <header><h1>الحجوزات والتقييمات</h1><button type="button" role="switch" aria-checked={d.here} className="mg-here" onClick={() => run(db.rpc('set_presence', { p_here: !d.here }))}><span><b>{d.here ? 'أنا في المحل' : 'أنا مش في المحل'}</b><small>{d.here ? 'مواعيد النهارده مفتوحة للحجز' : 'مواعيد النهارده مقفولة'}</small></span><i/></button></header>
    <p role="alert">{err}</p>
    <div className="seg3" role="tablist">{[`الحجوزات (${open.length})`, `التقييمات (${waiting} مستني)`].map((n, i) => <button type="button" role="tab" key={i} aria-selected={tab === i} onClick={() => setTab(i)}>{n}</button>)}</div>
    {tab === 0 ? <>
      <label className="mg-all"><input type="checkbox" checked={all} onChange={e => setAll(e.target.checked)}/>اعرض المنتهي والملغي</label>
      {!list.length && <p className="mg-empty">مفيش حجوزات.</p>}
      <div className="mg-grid">{list.map(b => <article key={b.id}>
        <div className="mg-row"><b>{b.name}</b><em className={b.status}>{STATUS[b.status]}</em></div>
        <div className="mg-when"><bdi>{b.day}</bdi><bdi>{b.slot}</bdi></div><p>{b.device}{b.issue && ' · ' + b.issue}</p>
        <div className="mg-acts"><a href={'tel:' + b.phone} aria-label="اتصل"><LuPhone/></a><a href={wa('2' + b.phone, `أهلًا ${b.name}، بنأكد ميعادك يوم ${b.day} الساعة ${b.slot}.`)} target="_blank" rel="noreferrer" aria-label="واتساب"><FaWhatsapp/></a>
          {b.status === 'new' && <button type="button" className="main" onClick={() => set(b.id, 'confirmed')}>أكد</button>}
          {b.status === 'confirmed' && <button type="button" className="main" onClick={() => set(b.id, 'done')}>تم</button>}
          {(b.status === 'new' || b.status === 'confirmed') && <button type="button" onClick={() => set(b.id, 'cancelled')}>إلغاء</button>}</div></article>)}</div></> :
      <div className="mg-grid">{!d.r.length && <p className="mg-empty">لسه مفيش تقييمات.</p>}{d.r.map(r => <article key={r.id}>
        <div className="mg-row"><b>{r.name}</b><em className={r.approved ? 'done' : 'new'}>{r.approved ? 'ظاهر' : 'مستني'}</em></div><Stars n={r.stars}/><p>{r.body}</p>
        <div className="mg-acts"><button type="button" className="main" onClick={() => run(db.from('reviews').update({ approved: !r.approved }).eq('id', r.id))}>{r.approved ? 'اخفيه' : 'وافق وانشره'}</button></div></article>)}</div>}
  </div>;
}
