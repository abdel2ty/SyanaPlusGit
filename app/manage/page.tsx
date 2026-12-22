'use client';
import { useCallback, useEffect, useState } from 'react';
import { db } from '@/lib/db';
import { PageHero } from '@/components/ui';
import { LuTag } from 'react-icons/lu';

const STATUS: Record<string, string> = { new: 'جديد', confirmed: 'متأكد', done: 'تم', cancelled: 'ملغي' };

export default function Manage() {
  const [d, setD] = useState<{ b: any[]; r: any[]; p: any[] }>({ b: [], r: [], p: [] }), [err, setErr] = useState('');
  const load = useCallback(async () => {
    const [b, r, p] = await Promise.all(['bookings', 'reviews', 'products'].map(t => db.from(t).select('*').order('id', { ascending: false }).limit(100)));
    if (b.error || r.error || p.error) setErr('مقدرناش نحمّل. اتأكد إن ملف 017 اتشغّل في Supabase.');
    setD({ b: b.data || [], r: r.data || [], p: p.data || [] });
  }, []);
  useEffect(() => { load(); }, [load]);
  const run = async (q: PromiseLike<{ error: any }>) => { const { error } = await q; setErr(error ? 'التعديل متحفظش.' : ''); load(); };
  const add = async (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const form = e.currentTarget, f = new FormData(form);
    await run(db.from('products').insert({ name: f.get('name'), price: Number(f.get('price')), image_url: f.get('image') || null })); form.reset(); };
  return <div className="sp tools"><PageHero plain icon={LuTag} title="الحجوزات والمتجر" sub="تابع الطلبات والتقييمات والمنتجات."/><p role="alert">{err}</p>
    <section><h2>الحجوزات</h2>{!d.b.length && <p>مفيش حجوزات.</p>}{d.b.map(b => <div key={b.id}><p><b>{b.name}</b> <a href={'tel:' + b.phone}>{b.phone}</a><br/>{b.device} {b.issue}<br/><bdi>{b.day}</bdi>، <bdi>{b.slot}</bdi></p>
      <select aria-label="الحالة" value={b.status} onChange={e => run(db.from('bookings').update({ status: e.target.value }).eq('id', b.id))}>{Object.entries(STATUS).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></div>)}</section>
    <section><h2>التقييمات</h2>{d.r.map(r => <div key={r.id}><p><b>{r.name}</b> {'★'.repeat(r.stars)}<br/>{r.body}</p><div className="row">
      <button className="t-btn" onClick={() => run(db.from('reviews').update({ approved: !r.approved }).eq('id', r.id))}>{r.approved ? 'اخفيه' : 'وافق وانشره'}</button></div></div>)}</section>
    <section><h2>المنتجات</h2><form onSubmit={add} className="stack">
      <input name="name" placeholder="اسم المنتج" aria-label="اسم المنتج" required minLength={2}/>
      <input name="price" type="number" min="0" step="0.01" placeholder="السعر" aria-label="السعر" required/>
      <input name="image" type="url" placeholder="لينك الصورة (اختياري)" aria-label="لينك الصورة"/>
      <button className="t-btn">ضيف المنتج</button></form>
      {d.p.map(p => <div key={p.id} className="row" style={{ marginTop: 8 }}><span style={{ flex: 1 }}>{p.name} ({Number(p.price)})</span>
        <button className="t-btn" onClick={() => run(db.from('products').update({ active: !p.active }).eq('id', p.id))}>{p.active ? 'اخفيه' : 'اعرضه'}</button></div>)}</section>
  </div>;
}
