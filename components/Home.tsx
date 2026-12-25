'use client';
import Link from 'next/link';
import Services, { LiveStatus, openWidget } from './Services';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuChevronLeft, LuCpu, LuTimer, LuCalculator, LuCalendarCheck, LuStethoscope, LuImages, LuMapPin } from 'react-icons/lu';

// Home tab: headline beside the tracking card, then the three services, the other sections,
// common faults, reviews and the WhatsApp banner. Every block sits on the same grid.
export default function Home({ count, faults, go, ask, children }: { count: number | null; faults: [string, string, string][]; go: (t: 'faults' | 'queue' | 'work' | 'help') => void; ask: string; children: React.ReactNode }) {
  return <div className="home">
    <section className="home-hero">
      <div className="home-hero-tx">
        <LiveStatus />
        <h1>جهازك في إيد أمينة، <em>وأنت مطمّن.</em></h1>
        <p>اعرف جهازك وصل لفين، دورك إمتى، وتكلفة الصيانة قبل ما تيجي.</p>
        <div className="home-cta">
          <button type="button" className="btn btn-primary" onClick={() => go('queue')}><LuTimer aria-hidden="true" />اعرف دورك</button>
          <Link className="btn" href="/estimate"><LuCalculator aria-hidden="true" />احسب السعر</Link>
        </div>
        <button type="button" className="lead-tour" onClick={() => dispatchEvent(new Event('tour'))}>أول مرة هنا؟ خد جولة سريعة</button>
      </div>
      <div className="home-track" data-tour="track">{children}</div>
    </section>

    <section className="home-sec" data-tour="services">
      <h2>خدماتنا</h2>
      <div className="home-cards three">
        <button type="button" className="home-card" onClick={() => openWidget(0)}><LuCalendarCheck aria-hidden="true" /><b>احجز ميعاد</b><small>اختار اليوم والساعة اللي يناسبوك.</small></button>
        <button type="button" className="home-card" onClick={() => openWidget(1)}><LuStethoscope aria-hidden="true" /><b>افحص موبايلك</b><small>اطمن على جهازك بنفسك في دقايق.</small></button>
        <Link className="home-card" href="/estimate"><LuCalculator aria-hidden="true" /><b>احسب التكلفة</b><small>اعرف سعر تقريبي قبل ما تيجي.</small></Link>
      </div>
    </section>

    <section className="home-sec">
      <h2>من المحل</h2>
      <div className="home-cards four" data-tour="more">
        <button type="button" className="home-card" onClick={() => go('queue')}><LuTimer aria-hidden="true" /><b>الطابور <em>{count ?? '…'}</em></b><small>أجهزة في المحل دلوقتي.</small></button>
        <button type="button" className="home-card" data-tour="lab" onClick={() => go('faults')}><LuCpu aria-hidden="true" /><b>موبايلك من جوه</b><small>كل قطعة وظيفتها إيه.</small></button>
        <button type="button" className="home-card" onClick={() => go('work')}><LuImages aria-hidden="true" /><b>أعمالنا</b><small>صور قبل وبعد التصليح.</small></button>
        <button type="button" className="home-card" onClick={() => go('help')}><LuMapPin aria-hidden="true" /><b>زورنا</b><small>العنوان وطريقة الوصول.</small></button>
      </div>
    </section>

    <section className="home-sec" data-tour="chips">
      <h2>موبايلك فيه إيه؟</h2>
      <div className="home-faults">{faults.map(([n, , slug]) => <Link key={slug} href={'/fault/' + slug}>{n}<LuChevronLeft aria-hidden="true" /></Link>)}</div>
    </section>

    <Services />

    <a className="home-wa" href={ask} target="_blank" rel="noreferrer">
      <FaWhatsapp aria-hidden="true" />
      <span><b>كلمنا على واتساب</b><small>رد سريع من المحل</small></span>
      <LuChevronLeft aria-hidden="true" />
    </a>
  </div>;
}
