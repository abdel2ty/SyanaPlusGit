'use client';
import { useState } from 'react';
import { LuCalendarCheck, LuStar, LuStethoscope } from 'react-icons/lu';
import Sheet from './widgets/Sheet';
import Booking from './widgets/Booking';
import Checkup from './widgets/Checkup';
import ReviewForm, { ReviewStrip } from './widgets/Reviews';

const W = [['احجز ميعاد', 'كاليندر ذكي', LuCalendarCheck, Booking], ['فحص الموبايل', '6 اختبارات', LuStethoscope, Checkup], ['قيّم تجربتك', 'رأيك يهمنا', LuStar, ReviewForm]] as const;
export default function QuickLinks() {
  const [open, setOpen] = useState<number | null>(null), Body = open === null ? null : W[open][3];
  return <div className="quickgrid">
    <div className="qg">{W.map(([name, hint, Icon], i) => <button type="button" key={name} onClick={() => setOpen(i)}><Icon aria-hidden="true"/><b>{name}</b><small>{hint}</small></button>)}</div>
    <ReviewStrip/>
    {Body && <Sheet title={W[open!][0]} onClose={() => setOpen(null)}><Body/></Sheet>}
  </div>;
}
