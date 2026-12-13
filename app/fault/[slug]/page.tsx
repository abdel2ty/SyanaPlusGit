'use client';
import Install from '@/components/Install';
import Logo from '@/components/Logo';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuHouse } from 'react-icons/lu';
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
  if (!f) return <section className="fault"><Link className="home-btn" href="/"><LuHouse aria-hidden="true" />ارجع للرئيسية</Link><h1>العطل ده مش موجود</h1></section>;
  const href = wa(shop?.whatsapp || '', faultMsg(f.slug, f.title, dev));
  return <section className="fault">
    <header className="f-bar"><Link href="/" aria-label="الرئيسية"><Logo/></Link><Install/></header>
    <div className="f-box">
    <div className="f-head"><h1>{f.title}</h1><p className="lead">{f.lead}</p></div>
    <div className="f-grid"><div className="f-art">
    <FaultArt kind={f.scene} />
    <Compare kind={f.scene} />
    <ol className="legend">{f.legend.map((t, i) => <li key={t}><b>{i + 1}</b>{t}</li>)}</ol></div>
    <div className="f-body">
    <div className="f-frame">
    <div className="card"><h2>إيه اللي حصل؟</h2><p>{f.happened}</p></div>
    <div className="card"><h2>الأعراض</h2><ul className="sym">{f.symptoms.map(t => <li key={t}>{t}</li>)}</ul></div>
    <div className="card"><h2>هنعمل إيه في الورشة؟</h2><ol className="wlist">{f.steps.map(t => <li key={t}>{t}</li>)}</ol></div>
 <div className="card tipbox"><h2>نصيحة</h2><p>{f.tip}</p></div>
    </div>
    <a className="wa-cta" data-snd href={href} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true" />اسأل على واتساب</a>
    <Link className="home-btn" href="/"><LuHouse aria-hidden="true" />ارجع للرئيسية</Link>
    <h2 className="more-h">أعطال تانية</h2><div className="more">{FAULTS.filter(x => x.slug !== f.slug).map(x => <Link key={x.slug} href={'/fault/' + x.slug}>{x.title}</Link>)}</div>
    </div></div>
    </div>
  </section>;
}
