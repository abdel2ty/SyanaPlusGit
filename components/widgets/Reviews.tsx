'use client';
import { useEffect, useState } from 'react';
import { db } from '@/lib/db';
import Stars from './Stars';

// Approved reviews only (the database enforces it), sliding by themselves.
export function ReviewStrip() {
  const [list, setList] = useState<any[]>([]);
  useEffect(() => { db.from('reviews').select('id,name,stars,body').eq('approved', true).order('id', { ascending: false }).limit(20).then(({ data }) => setList(data || [])); }, []);
  if (!list.length) return <section className="rv"><h2>آراء العملاء</h2><p>لسه مفيش آراء منشورة.</p></section>;
  const avg = list.reduce((t, r) => t + r.stars, 0) / list.length;
  const base = Array.from({ length: Math.ceil(4 / list.length) }, () => list).flat();
  return <section className="rv" aria-label="آراء العملاء"><h2>آراء العملاء <Stars n={Math.round(avg)}/><small>{avg.toFixed(1)}</small></h2>
    <div className="rv-win" tabIndex={0}><div className="rv-track" style={{ animationDuration: base.length * 6 + 's' }}>
      {[0, 1].map(k => <ul key={k} aria-hidden={k === 1}>{base.map((r, i) => <li key={i}><Stars n={r.stars}/><p>{r.body}</p><b>{r.name}</b></li>)}</ul>)}</div></div></section>;
}

export default function ReviewForm() {
  const [stars, setStars] = useState(0), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (!stars) return setMsg('اختار عدد النجوم الأول.'); const form = e.currentTarget, f = new FormData(form); setBusy(true);
    const { error } = await db.rpc('add_review', { p_name: f.get('name'), p_stars: stars, p_body: f.get('body') });
    setBusy(false); if (!error) { form.reset(); setStars(0); } setMsg(error ? 'التقييم متبعتش، جرّب تاني.' : 'شكرًا، تقييمك هيظهر بعد المراجعة.');
  };
  return <section><form onSubmit={send} className="stack"><Stars n={stars} onPick={setStars}/>
    <input name="name" placeholder="اسمك" aria-label="اسمك" required minLength={2} maxLength={40}/>
    <input name="body" placeholder="رأيك" aria-label="رأيك" required minLength={3} maxLength={300}/>
    <button className="t-btn" disabled={busy}>ابعت تقييمك</button><p role="status">{msg}</p></form></section>;
}
