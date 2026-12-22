'use client';
import Sub from '@/components/Sub';
import { LuStar } from 'react-icons/lu';
import { useEffect, useState } from 'react';
import { db } from '@/lib/db';

export default function Reviews() {
  const [list, setList] = useState<any[] | null>(null), [stars, setStars] = useState(5), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { db.from('reviews').select('id,name,stars,body').eq('approved', true).order('id', { ascending: false }).limit(50).then(({ data, error }) => { if (error) setMsg('مقدرناش نجيب التقييمات.'); setList(data || []); }); }, []);
  const send = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget, f = new FormData(form); setBusy(true);
    const { error } = await db.rpc('add_review', { p_name: f.get('name'), p_stars: stars, p_body: f.get('body') });
    setBusy(false); if (!error) form.reset(); setMsg(error ? 'التقييم متبعتش، جرّب تاني.' : 'شكرًا، تقييمك هيظهر بعد المراجعة.');
  };
  return <Sub title="آراء العملاء" sub="رأيك بيفرق معانا." icon={LuStar}>
    <section><form onSubmit={send} className="stack">
      <div className="row">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} className="t-btn" aria-label={n + ' نجوم'} aria-pressed={n <= stars} onClick={() => setStars(n)}>★</button>)}</div>
      <input name="name" placeholder="اسمك" aria-label="اسمك" required minLength={2} maxLength={40}/>
      <input name="body" placeholder="رأيك" aria-label="رأيك" required minLength={3} maxLength={300}/>
      <button className="t-btn" disabled={busy}>ابعت تقييمك</button><p role="status">{msg}</p></form></section>
    {!list ? <p>بنحمّل…</p> : !list.length ? <p>لسه مفيش تقييمات، ابدأ انت.</p> :
      list.map(r => <section key={r.id}><b>{r.name}</b> <span aria-label={r.stars + ' من 5'}>{'★'.repeat(r.stars)}</span><p>{r.body}</p></section>)}
  </Sub>;
}
