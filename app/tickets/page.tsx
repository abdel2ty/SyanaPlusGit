'use client';
import { Empty, Loader, PageHero } from '@/components/ui';
import { LuWrench, LuClipboardPlus } from 'react-icons/lu';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { db, AR, useData, useSoft, num, fold } from '@/lib/db';
import { WarrantyBadge } from '@/components/Warranty';
import { wState } from '@/lib/warranty';
import { useShop } from '@/lib/shop';
import { groupOf, NEXT } from '@/lib/stages';
const TABS = [['open','المفتوحة'],['check','فحص وموافقة'],['wait','في الطابور'],['work','إصلاح واختبار'],['ready','جاهزة'],['warranty','ضمان'],['done','مسلّمة / ملغية'],['all','الكل']] as const;
const isOpen = (s:string) => !['delivered','cancelled'].includes(s);
export default function Tickets() {
  const [q,setQ] = useState(''), [g,setG] = useState('open'), seg = useRef<HTMLDivElement>(null);
  useEffect(() => { const p = new URLSearchParams(location.search).get('g'); if (p) setG(p); }, []);
  const [rows] = useData(() => db.from('repair_tickets').select('*,customers(full_name,phone)').order('received_at',{ascending:false}).limit(200));
  // The chosen filter may sit off-screen in the scrolling strip (for example when opened from the dashboard): bring it into view.
  useEffect(() => { const box = seg.current, on = box?.querySelector<HTMLElement>('[aria-pressed=true]'); if (box && on) { const a = on.getBoundingClientRect(), b = box.getBoundingClientRect(); box.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2 }); } }, [g, !!rows]);
  const [cl] = useSoft(() => db.from('warranty_claims').select('ticket_id').eq('status','new')), shop = useShop();
  if (!rows) return <Loader/>;
  const claimed = new Set((cl ?? []).map((c:any) => c.ticket_id)), soon = shop.warranty_soon_days;
  const pass = (r:any) => g==='warranty' ? (claimed.has(r.id) || wState(r,soon)==='soon' || (r.is_warranty && isOpen(r.status))) : g==='all' || (g==='open' ? isOpen(r.status) : g==='done' ? !isOpen(r.status) : groupOf(r.status)?.key===g);
  const needle = fold(q), list = rows.filter((r:any) => pass(r) && fold([String(num(r)),r.ref,r.model,r.brand,r.imei,r.customers.full_name,r.customers.phone].join(' ')).includes(needle));
  return <div className="list-page"><PageHero plain icon={LuWrench} title="الأجهزة" sub={list.length + ' جهاز'}><Link className="btn" href="/tickets/new"><LuClipboardPlus aria-hidden="true"/>استلام جهاز</Link></PageHero>
    <input className="search" type="search" enterKeyHint="search" aria-label="بحث في الأجهزة" placeholder="ابحث بالرقم أو الاسم أو الموديل" value={q} onChange={e=>setQ(e.target.value)}/>
    <div className="seg" role="group" aria-label="التصفية" ref={seg}>{TABS.map(([k,n]) => <button key={k} type="button" aria-pressed={g===k} onClick={()=>setG(k)}>{n}</button>)}</div>
    {list.map((r:any) => { const c = groupOf(r.status)?.color;
      return <Link className="trow" data-g={groupOf(r.status)?.key ?? r.status} key={r.id} href={'/tickets/'+r.id}><span className="num" style={{ background: c ? c+'26' : undefined }}>{num(r)}</span>
        <span><b><bdi>{r.brand} {r.model}</bdi></b><small><bdi>{r.customers.full_name}</bdi></small><WarrantyBadge t={r} soon={soon} claim={claimed.has(r.id)}/></span>
        <span className="st"><span className="chip" style={{ borderColor: c }}><i style={{ background: c }}/>{AR[r.status]}</span>{isOpen(r.status) && <small>{NEXT[r.status]}</small>}</span></Link>; })}
    {!list.length && <Empty icon={LuWrench} title={q.trim() ? 'مفيش جهاز بالبحث ده' : 'مفيش أجهزة هنا'} sub={q.trim() ? undefined : g==='open' ? 'استلم أول جهاز من زرار «استلام جهاز».' : 'جرّب تغيّر التصفية.'}>
      {q.trim() && <button type="button" className="ghost" onClick={()=>setQ('')}>امسح البحث</button>}{!q.trim() && g!=='all' && <button type="button" className="ghost" onClick={()=>setG('all')}>اعرض الكل</button>}</Empty>}</div>;
}
