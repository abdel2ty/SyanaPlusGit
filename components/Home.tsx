'use client';
import Deck from './Deck';
import Figure from './Figure';
import Link from 'next/link';
import Services, { LiveStatus } from './Services';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuChevronLeft, LuCpu, LuTimer, LuCalculator, LuBadgeCheck, LuMapPin } from 'react-icons/lu';

// Home tab: a calm hero with the live shop status and quick booking/checkup/price cards,
// followed by the tracking card, the maintenance lab shortcut, services and the shop shortcuts.
export default function Home({ count, faults, go, ask, children }: { count: number | null; faults: [string, string, string][]; go: (t: 'faults' | 'queue' | 'work' | 'help') => void; ask: string; children: React.ReactNode }) {
  return <div className="home">
    <section className="home-hero" data-tour="services">
      <div className="home-hero-tx">
        <LiveStatus />
        <h1>جهازك في إيد أمينة،<br /><span>وأنت مطمّن.</span></h1>
        <p>اعرف جهازك وصل لفين، دورك إمتى، وتكلفة الصيانة قبل ما تيجي.</p>
        <div className="home-cta">
          <button type="button" className="btn btn-primary" onClick={() => go('queue')}><LuTimer aria-hidden="true" />اعرف دورك</button>
          <Link className="btn" href="/estimate"><LuCalculator aria-hidden="true" />احسب السعر</Link>
        </div>
        <button type="button" className="lead-tour" onClick={() => dispatchEvent(new Event('tour'))}>أول مرة هنا؟ خد جولة سريعة</button>
      </div>
      <div className="home-hero-art" aria-hidden="true"><Figure pose={3} /></div>
      <div className="home-hero-deck"><Deck /></div>
    </section>

    <div className="home-grid">
      <div className="home-main">
        <div data-tour="track">{children}</div>
        <button type="button" data-tour="lab" className="home-lab" onClick={() => go('faults')}>
          <span className="home-lab-ic"><LuCpu aria-hidden="true" /></span>
          <span className="home-lab-tx"><b>شوف موبايلك من جوه</b><small>اعرف كل قطعة وظيفتها إيه وإيه اللي بيبوظها.</small></span>
          <LuChevronLeft aria-hidden="true" />
        </button>
        <Services />
      </div>

      <aside className="home-side">
        <div data-tour="more" className="home-tiles">
          <button type="button" className="home-tile" onClick={() => go('queue')}><small>في الدور دلوقتي</small><b>{count ?? '…'}</b><span>أجهزة في الطابور <LuChevronLeft aria-hidden="true" /></span></button>
          <Link className="home-tile" href="/estimate"><small>التكلفة</small><b>السعر</b><span>احسب تكلفة التصليح <LuChevronLeft aria-hidden="true" /></span></Link>
          <button type="button" className="home-tile" onClick={() => go('work')}><small>من الورشة</small><b>أعمالنا</b><span>قبل وبعد <LuChevronLeft aria-hidden="true" /></span></button>
          <button type="button" className="home-tile" onClick={() => go('help')}><small>العنوان والتواصل</small><b>زورنا</b><span>طريقة الوصول <LuChevronLeft aria-hidden="true" /></span></button>
        </div>

        <section className="card home-faults" data-tour="chips">
          <h2>موبايلك فيه إيه؟</h2>
          <div className="chips">{faults.map(([n, , slug]) => <Link key={slug} href={'/fault/' + slug}>{n}</Link>)}</div>
        </section>

        <a className="home-wa" href={ask} target="_blank" rel="noreferrer">
          <FaWhatsapp aria-hidden="true" />
          <span><b>كلمنا على واتساب</b><small>رد سريع من المحل</small></span>
        </a>
      </aside>
    </div>
  </div>;
}
