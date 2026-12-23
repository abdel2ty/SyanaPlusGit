'use client';
import { useCallback, useEffect, useState } from 'react';
import { db, wa } from '@/lib/db';
import Stars from '@/components/widgets/Stars';

const STATUS: Record<string, string> = { new: 'مستني تأكيد', confirmed: 'متأكد', done: 'خلص', cancelled: 'ملغي' };
const date = (add = 0) => new Date(Date.now() + add * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const dayName = (d: string) => d === date() ? 'النهارده' : d === date(1) ? 'بكرة' : new Date(d + 'T12:00:00Z').toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const time = (s: string) => { const h = parseInt(s, 10); return `${h % 12 || 12} ${h < 12 ? 'ص' : 'م'}`; };
const FILTERS = [['new', 'محتاج تأكيد'], ['confirmed', 'المؤكد'], ['old', 'السابق']] as const;

export default function Manage() {
  const [d, setD] = useState<{ b: any[]; r: any[]; here: boolean } | null>(null), [err, setErr] = useState('');
  const [tab, setTab] = useState(0), [filter, setFilter] = useState('new'), [ask, setAsk] = useState<number | null>(null);
  const load = useCallback(async () => {
    const [b, r, board] = await Promise.all([db.from('bookings').select('*').order('day').order('slot').gte('day', date(-30)), db.from('reviews').select('*').order('approved').order('id', { ascending: false }).limit(100), db.rpc('booking_board')]);
    if (b.error || r.error || board.error) return setErr('مش قادرين نعرض البيانات دلوقتي.');
    setErr(''); setD({ b: b.data || [], r: r.data || [], here: !!(board.data as any)?.present });
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  const run = async (q: PromiseLike<{ error: any }>) => { const { error } = await q; setAsk(null); if (error) return setErr('التغيير ما اتحفظش، جرّب تاني.'); load(); };
  const set = (id: number, status: string) => run(db.from('bookings').update({ status }).eq('id', id));

  if (!d) return <div className="mg"><h1>الحجوزات</h1>{err ? <div className="mg-empty" role="alert"><p>{err}</p><button type="button" className="mg-retry" onClick={load}>حاول تاني</button></div> : <p className="mg-empty">لحظة واحدة…</p>}</div>;
  const match = (b: any, f: string) => f === 'old' ? b.status === 'done' || b.status === 'cancelled' : b.status === f;
  const list = d.b.filter(b => match(b, filter)); if (filter === 'old') list.reverse();
  const days = Array.from(new Set<string>(list.map(b => b.day)));
  const today = d.b.filter(b => b.day === date() && b.status !== 'cancelled').length, waiting = d.r.filter(r => !r.approved).length;

  return <div className="mg">
    <h1>الحجوزات والتقييمات</h1>
    <button type="button" role="switch" aria-checked={d.here} className="mg-here" onClick={() => run(db.rpc('set_presence', { p_here: !d.here }))}><span><b>{d.here ? 'أنا في المحل' : 'أنا مش في المحل'}</b><small>{d.here ? 'العملاء يقدروا يحجزوا النهارده' : 'حجز النهارده مقفول'}</small></span><i/></button>
    <div className="mg-stats"><div><b>{today}</b>مواعيد النهارده</div><div><b>{d.b.filter(b => b.status === 'new').length}</b>محتاج تأكيد</div><div><b>{waiting}</b>رأي مستني</div></div>
    {err && <p role="alert">{err}</p>}
    <div className="seg3" role="tablist">{['الحجوزات', 'التقييمات'].map((n, i) => <button type="button" role="tab" key={n} aria-selected={tab === i} onClick={() => setTab(i)}>{n}</button>)}</div>
    {tab === 0 ? <>
      <div className="mg-chips">{FILTERS.map(([k, n]) => <button type="button" key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{n} ({d.b.filter(b => match(b, k)).length})</button>)}</div>
      {!list.length && <p className="mg-empty">مفيش حاجة هنا.</p>}
      {days.map(day => <section key={day}><h2>{dayName(day)}</h2><div className="mg-grid">{list.filter(b => b.day === day).map(b => <article key={b.id}>
        <div className="mg-row"><time>{time(b.slot)}</time><div><b>{b.name}</b><p>{b.device}{b.issue && '، ' + b.issue}</p></div><em className={b.status}>{STATUS[b.status]}</em></div>
        <div className="mg-links"><a href={'tel:' + b.phone}>اتصال</a><a href={wa('2' + b.phone, `أهلًا ${b.name}، بنأكد ميعادك ${dayName(b.day)} الساعة ${time(b.slot)}.`)} target="_blank" rel="noreferrer">واتساب</a></div>
        {(b.status === 'new' || b.status === 'confirmed') && <div className="mg-acts">{ask === b.id
          ? <><button type="button" className="danger" onClick={() => set(b.id, 'cancelled')}>أيوه، الغي الميعاد</button><button type="button" onClick={() => setAsk(null)}>رجوع</button></>
          : <><button type="button" className="main" onClick={() => set(b.id, b.status === 'new' ? 'confirmed' : 'done')}>{b.status === 'new' ? 'تأكيد الميعاد' : 'خلص'}</button><button type="button" onClick={() => setAsk(b.id)}>إلغاء</button></>}</div>}</article>)}</div></section>)}</> :
      <div className="mg-grid">{!d.r.length && <p className="mg-empty">لسه مفيش تقييمات.</p>}{d.r.map(r => <article key={r.id}>
        <div className="mg-row"><div><b>{r.name}</b><Stars n={r.stars}/></div><em className={r.approved ? 'done' : 'new'}>{r.approved ? 'ظاهر' : 'مستني'}</em></div><p>{r.body}</p>
        <div className="mg-acts"><button type="button" className={r.approved ? '' : 'main'} onClick={() => run(db.from('reviews').update({ approved: !r.approved }).eq('id', r.id))}>{r.approved ? 'إخفاء' : 'نشر'}</button></div></article>)}</div>}
  </div>;
}
