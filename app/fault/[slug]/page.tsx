'use client';
import Install from '@/components/Install';
import Logo from '@/components/Logo';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuChevronLeft, LuHouse } from 'react-icons/lu';
import FaultArt from '@/components/phone/scenes';
import Compare from '@/components/phone/Compare';
import { FAULTS } from '@/lib/faults';
import { useShop } from '@/lib/shop';
import { wa } from '@/lib/db';
import { faultMsg } from '@/lib/msgs';

export default function FaultPage() {
  const { slug } = useParams<{ slug: string }>();
  const f = FAULTS.find(x => x.slug === slug);
  const shop: any = useShop();
  const [dev, setDev] = useState('');
  useEffect(() => { try { setDev(localStorage.getItem('myDevice') || ''); } catch {} }, []);
  if (!f) return <section className="fx"><Link className="fx-back" href="/"><LuHouse aria-hidden="true" />ارجع للرئيسية</Link><div className="card zero"><h1>العطل ده مش موجود</h1><p>ممكن اللينك اتغير. اختار عطل تاني من الرئيسية.</p></div></section>;
  const href = wa(shop?.whatsapp || '', faultMsg(f.slug, f.title, dev));
  return <section className="fx">
    <header className="fx-bar">
      <Link href="/" aria-label="الرئيسية" className="fx-logo"><Logo/></Link>
      <Link className="fx-back" href="/"><LuHouse aria-hidden="true" />الرئيسية</Link>
      <Install />
    </header>

    <div className="fx-hero">
      <div className="fx-copy">
        <span className="eyebrow">دليل الأعطال</span>
        <h1>{f.title}</h1>
        <p className="fx-lead">{f.lead}</p>
        <div className="fx-cta">
          <a className="wa-cta" href={href} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true" /><span><b>اسأل على واتساب</b><small>ابعتلنا نوع الجهاز وهنقولك الخطوة الجاية.</small></span></a>
        </div>
      </div>
      <div className="fx-art">
        <FaultArt kind={f.scene} />
        <Compare kind={f.scene} />
        <ol className="fx-legend">{f.legend.map((t, i) => <li key={t}><b>{i + 1}</b>{t}</li>)}</ol>
      </div>
    </div>

    <div className="fx-grid">
      <article className="card fx-card"><h2>إيه اللي حصل؟</h2><p>{f.happened}</p></article>
      <article className="card fx-card"><h2>الأعراض</h2><ul>{f.symptoms.map(t => <li key={t}>{t}</li>)}</ul></article>
      <article className="card fx-card"><h2>هنعمل إيه في الورشة؟</h2><ol>{f.steps.map(t => <li key={t}>{t}</li>)}</ol></article>
      <article className="card fx-card fx-tip"><h2>نصيحة</h2><p>{f.tip}</p></article>
    </div>

    <section className="fx-more">
      <h2>أعطال تانية</h2>
      <div className="fx-links">{FAULTS.filter(x => x.slug !== f.slug).map(x => <Link key={x.slug} href={'/fault/' + x.slug}>{x.title}<LuChevronLeft aria-hidden="true" /></Link>)}</div>
    </section>
  </section>;
}
