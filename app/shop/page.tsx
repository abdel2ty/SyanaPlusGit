'use client';
import Sub from '@/components/Sub';
import { LuShoppingBag } from 'react-icons/lu';
import { useEffect, useState } from 'react';
import { db, wa } from '@/lib/db';
import { useShop } from '@/lib/shop';

export default function Shop() {
  const shop = useShop(), [list, setList] = useState<any[] | null>(null), [err, setErr] = useState(false), [cart, setCart] = useState<Record<number, number>>({});
  useEffect(() => { db.from('products').select('*').eq('active', true).order('id', { ascending: false }).then(({ data, error }) => { setErr(!!error); setList(data || []); }); }, []);
  const add = (id: number, n: number) => setCart(c => ({ ...c, [id]: Math.max(0, (c[id] || 0) + n) }));
  const picked = (list || []).filter(p => cart[p.id]), total = picked.reduce((t, p) => t + p.price * cart[p.id], 0);
  const order = 'عايز أطلب:\n' + picked.map(p => `${p.name} × ${cart[p.id]}`).join('\n') + `\nالإجمالي: ${total} جنيه`;
  return <Sub title="الإكسسوارات" sub="اختار اللي محتاجه وابعت الطلب على واتساب." icon={LuShoppingBag}>
    {!list ? <p>بنحمّل…</p> : err ? <p role="alert">مقدرناش نجيب المنتجات، جرّب تاني.</p> : !list.length && <p>المنتجات هتتضاف قريب.</p>}
    {list?.map(p => <section key={p.id}>{p.image_url && <img src={p.image_url} alt="" loading="lazy" style={{ maxWidth: '100%', borderRadius: 10 }}/>}
      <h2>{p.name}</h2><p>{Number(p.price)} جنيه</p>
      <div className="row"><button className="t-btn" onClick={() => add(p.id, 1)}>ضيف</button>{!!cart[p.id] && <button className="t-btn" onClick={() => add(p.id, -1)}>شيل واحد ({cart[p.id]})</button>}</div></section>)}
    {picked.length > 0 && <a className="t-btn cart" href={wa(shop.whatsapp, order)} target="_blank" rel="noreferrer">اطلب على واتساب ({total} جنيه)</a>}
  </Sub>;
}
