'use client';
import Link from 'next/link';
import Services, { LiveStatus, openWidget } from './Services';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuChevronLeft } from 'react-icons/lu';
import { useShop, usePhoto } from '@/lib/shop';
import s from './Home.module.css';

export default function Home({ count, faults, go, ask, children }: { count: number | null; faults: [string, string, string][]; go: (t: 'faults' | 'queue' | 'work' | 'help') => void; ask: string; children: React.ReactNode }) {
  const shop = useShop(), photo = usePhoto(shop.desk_url);
  return <div className={s.home}>
    <header className={'hero' + (shop.desk_url ? ' photo' : '')} data-tour="services" style={photo ? { '--photo': `url("${photo}")` } as React.CSSProperties : undefined}><LiveStatus/>
      <h1>صيانة موبايلك،<br/>وانت شايف كل خطوة</h1><p>احجز ميعادك، تابع جهازك، وافحصه بنفسك.</p>
      <div><button type="button" className="hero-main" onClick={() => openWidget(0)}>احجز ميعاد</button><button type="button" onClick={() => openWidget(1)}>افحص موبايلك</button></div>
      <button type="button" className="hero-tour" onClick={() => dispatchEvent(new Event('tour'))}>أول مرة هنا؟ خد جولة</button></header>
    <div className={s.main}><div data-tour="track">{children}</div>
      <button type="button" data-tour="lab" className={s.feature} onClick={() => go('faults')}><span><b>شوف موبايلك من جوه</b><small>مجسم ثري دي لكل قطعة</small></span><LuChevronLeft aria-hidden="true"/></button>
    </div>
    <div className={s.side}>
      <div data-tour="more" className={s.grid}>
        <button type="button" className={s.tile} onClick={() => go('queue')}><b>{count ?? '…'}</b><small>أجهزة في الدور</small></button>
        <Link className={s.tile} href="/estimate"><b>السعر</b><small>احسب تكلفة التصليح</small></Link>
        <button type="button" className={s.tile} onClick={() => go('work')}><b>أعمالنا</b><small>قبل وبعد</small></button>
        <button type="button" className={s.tile} onClick={() => go('help')}><b>زورنا</b><small>العنوان والتواصل</small></button>
      </div>
      <Services/>
      <section className={s.box} data-tour="chips"><h2>موبايلك فيه إيه؟</h2><div className={s.chips}>{faults.map(([n, , slug]) => <Link key={slug} href={'/fault/' + slug}>{n}</Link>)}</div></section>
      <a className={s.wa} href={ask} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>كلمنا على واتساب</a>
    </div>
  </div>;
}
