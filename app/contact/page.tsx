'use client';
import Link from 'next/link';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuPhone, LuStore, LuChevronLeft } from 'react-icons/lu';
import { num } from '@/lib/db';
import { quick, hello } from '@/lib/msgs';
import Client from '@/components/Client';
import { PageHero } from '@/components/ui';
export default function Page() {
  return <Client>{({me,device,saveDevice,shop,ask}) => { const Q = quick(me ? me.device : device, me ? num(me) : null);
      return <div className="cpage">
        <PageHero icon={LuPhone} title={'كلّم ' + shop.contact_name} sub="بنرد عليك في أقرب وقت."/>
        <input aria-label="نوع جهازك" value={device} onChange={e => saveDevice(e.target.value)} placeholder="نوع جهازك (اختياري)" maxLength={40}/>
        <a className="wa-cta" data-rv data-snd href={ask(hello)} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/><span><b>ابدأ محادثة على واتساب</b><small dir="ltr">{shop.whatsapp}</small></span></a>
        <div className="card quick" data-rv><h2>رسايل جاهزة</h2>{Q.map(q => <a key={q.label} data-snd href={ask(q.text)} target="_blank" rel="noreferrer">{q.label}<LuChevronLeft aria-hidden="true"/></a>)}</div>
        <div className="branch" data-rv><Link href="/admin" prefetch={false} className="hid" tabIndex={-1} aria-hidden="true"><LuStore/></Link><p>لو عايز تفاصيل أكتر عن جهازك، عدّي علينا في الفرع.</p></div></div>; }}</Client>;
}
