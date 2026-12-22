'use client';
import Link from 'next/link';
import QuickLinks from './QuickLinks';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuCpu, LuTimer, LuBadgeCheck, LuWrench, LuMapPin, LuChevronLeft } from 'react-icons/lu';
import s from './Home.module.css';

export default function Home({ count, faults, go, ask, children }: { count: number | null; faults: [string, string, string][]; go: (t: 'faults' | 'queue' | 'work' | 'help') => void; ask: string; children: React.ReactNode }) {
  return <div className={s.home}>
    <header className={s.hello}><h1>أهلًا بيك</h1><p>تابع جهازك أو اعرف عطله.</p><button type="button" className="tour-go" onClick={() => dispatchEvent(new Event('tour'))}>إزاي أستخدم الموقع؟</button></header>
    <div className={s.main}><div data-tour="track">{children}</div>
      <button type="button" data-tour="lab" className={s.feature} onClick={() => go('faults')}><LuCpu aria-hidden="true"/><span><b>شوف موبايلك من جوه</b><small>مجسم ثري دي لكل قطعة</small></span><LuChevronLeft aria-hidden="true"/></button>
    </div>
    <div className={s.side}>
      <div data-tour="more" className={s.grid}>
        <button type="button" className={s.tile} onClick={() => go('queue')}><LuTimer aria-hidden="true"/><b>{count ?? '…'}</b><small>أجهزة في الدور</small></button>
        <Link className={s.tile} href="/estimate"><LuWrench aria-hidden="true"/><b>السعر</b><small>احسب تكلفة التصليح</small></Link>
        <button type="button" className={s.tile} onClick={() => go('work')}><LuBadgeCheck aria-hidden="true"/><b>أعمالنا</b><small>قبل وبعد</small></button>
        <button type="button" className={s.tile} onClick={() => go('help')}><LuMapPin aria-hidden="true"/><b>زورنا</b><small>العنوان والتواصل</small></button>
      </div>
      <QuickLinks/>
      
      <section className={s.box} data-tour="chips"><h2>موبايلك فيه إيه؟</h2><div className={s.chips}>{faults.map(([n, , slug]) => <Link key={slug} href={'/fault/' + slug}>{n}</Link>)}</div></section>
      <a className={s.wa} href={ask} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>كلمنا على واتساب</a>
    </div>
  </div>;
}
