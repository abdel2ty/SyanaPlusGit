'use client';
import Link from 'next/link';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuChevronLeft, LuTriangleAlert } from 'react-icons/lu';
import type { Diag } from '@/lib/diagnosis';
import { faultMsg } from '@/lib/msgs';

// What the customer reads about the fault the technician picked. Used inside the 3D widget and in the no-WebGL sheet.
export default function FaultBody({ d, ask, device }: { d: Diag; ask: (text: string) => string; device: string }) {
  return <div className="pl-card2 pl-scroll pl-fault" aria-live="polite">
    <span className="pf-tag"><LuTriangleAlert aria-hidden="true" />العطل في جهازك</span>
    <h3>{d.title}</h3>
    {d.group === 'sw' && <p className="pf-sw">ده عطل في السوفتوير: مفيش قطعة بايظة، المشكلة في البرنامج اللي شغّال على مخ الجهاز (البوردة).</p>}
    <h4>إيه اللي حصل؟</h4><p>{d.happened}</p>
    <h4>الأعراض</h4><ul>{d.symptoms.map(x => <li key={x}>{x}</li>)}</ul>
    <h4>هنعمل إيه في الورشة؟</h4><ol>{d.steps.map(x => <li key={x}>{x}</li>)}</ol>
    <h4>نصيحة</h4><p>{d.tip}</p>
    <div className="pl-acts"><a className="pl-ask" href={ask(faultMsg(d.slug, d.title, device))} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true" />اسأل عن {d.title}</a>
      {d.page && <Link className="pl-more" href={'/fault/' + d.page}>شوف العطل بالتفصيل<LuChevronLeft aria-hidden="true" /></Link>}</div>
  </div>;
}
