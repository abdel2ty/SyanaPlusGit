'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useData, useSoft, money, all, total, wa, cairoDay, AR, num, fold } from '@/lib/db';
import { Empty, Loader, PageHero } from '@/components/ui';
import { LuUsers } from 'react-icons/lu';
export default function Customers() {
  const [q,setQ] = useState('');
  const [rows] = useData(() => all('customers','*,repair_tickets(id,ref,brand,model,status,received_at,invoices(revenue),payments(amount))'));
  const [ledger] = useSoft(() => all('reward_ledger','*'));
  if (!rows) return <Loader/>;
  const led = (id:string) => (ledger ?? []).filter((x:any) => x.customer_id===id), kids = (id:string) => rows.filter((x:any) => x.referred_by===id).length;
  const needle = fold(q), list = rows.filter((c:any) => fold(c.full_name+' '+c.phone).includes(needle));
  return <div className="cust-page cq"><PageHero plain icon={LuUsers} title="العملاء" sub={rows.length + ' عميل'}/><form className="cust-search" role="search" onSubmit={e=>e.preventDefault()}><input type="search" enterKeyHint="search" aria-label="بحث في العملاء" placeholder="بحث بالاسم أو الموبايل" value={q} onChange={e=>setQ(e.target.value)}/></form>
    {!list.length && <Empty icon={LuUsers} title={q.trim() ? 'مفيش عميل بالاسم أو الرقم ده' : 'لسه مفيش عملاء'} sub={q.trim() ? undefined : 'العميل بيتسجل أول ما تستلم له جهاز.'}>{q.trim() && <button type="button" className="ghost" onClick={()=>setQ('')}>امسح البحث</button>}</Empty>}
    <div className="cust-grid">{list.map((c:any) => {
      const tickets = c.repair_tickets, billed = tickets.filter((t:any)=>[].concat(t.invoices||[]).length);
      const spent = total(billed.flatMap((t:any)=>[].concat(t.invoices)),'revenue'), due = spent - total(billed.flatMap((t:any)=>t.payments),'amount');
      return <section key={c.id}><details><summary><span className="cu-id"><b><bdi>{c.full_name}</bdi></b><bdi dir="ltr" className="cu-ph">{c.phone}</bdi></span>
          <span className="cu-meta"><span><bdi>{tickets.length}</bdi> زيارة</span><span>تعامل <bdi>{money(spent)}</bdi></span>{due>0 && <span className="cu-due">عليه <bdi>{money(due)}</bdi></span>}</span></summary>
        <p><a href={wa(c.phone)} target="_blank" rel="noreferrer">مراسلة واتساب</a></p>
        {c.referral_code && <p className="px-info">كود الإحالة: <b><bdi dir="ltr">{c.referral_code}</bdi></b> · رصيد المكافآت <b><bdi>{money(total(led(c.id),'egp'))}</bdi></b>{kids(c.id) > 0 && <> · جابلنا <bdi>{kids(c.id)}</bdi> عميل</>}{c.referred_by && <> · جاي من <bdi>{rows.find((x:any) => x.id===c.referred_by)?.full_name}</bdi></>}</p>}
        {led(c.id).length > 0 && <details className="px-led"><summary>سجل المكافآت</summary>{led(c.id).map((x:any) => <div className="logrow" key={x.id}><span>{x.note}</span><small><bdi>{money(x.egp)}</bdi> · {cairoDay(x.created_at)}</small></div>)}</details>}
        {tickets.map((t:any) => <Link className="row" key={t.id} href={'/tickets/'+t.id}><b>{num(t)}</b><span><bdi>{t.brand} {t.model}</bdi></span><span>{AR[t.status]}</span><span>{cairoDay(t.received_at)}</span></Link>)}</details></section>; })}</div></div>;
}
