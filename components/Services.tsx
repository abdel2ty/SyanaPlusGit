'use client';
import { useEffect, useState } from 'react';
import { db } from '@/lib/db';
import Sheet from './widgets/Sheet';
import Booking from './widgets/Booking';
import Checkup from './widgets/Checkup';
import ReviewForm, { ReviewStrip } from './widgets/Reviews';

const W = [['احجز ميعاد', 'اختار اليوم والساعة', Booking], ['فحص الموبايل', 'اطمن على جهازك في دقايق', Checkup], ['قيّم تجربتك', 'رأيك بيظهر بعد المراجعة', ReviewForm]] as const;
export const openWidget = (i: number) => dispatchEvent(new CustomEvent('widget', { detail: i }));

export function LiveStatus() {
  const [b, set] = useState<{ present: boolean; working: number } | null>(null);
  useEffect(() => { db.rpc('booking_board').then(({ data }) => data && set(data as any)); }, []);
  if (!b) return null;
  return <span className="live"><i className={b.present ? '' : 'off'}/>{!b.present ? 'مش في المحل دلوقتي' : b.working ? `في المحل وشغالين على ${b.working}` : 'في المحل ومتاحين'}</span>;
}

export default function Services() {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => { const on = (e: Event) => setOpen((e as CustomEvent).detail); addEventListener('widget', on); return () => removeEventListener('widget', on); }, []);
  const Body = open === null ? null : W[open][2];
  return <div className="services"><ReviewStrip/><button type="button" className="rate" onClick={() => openWidget(2)}>قيّم تجربتك معانا</button>
    {Body && <Sheet title={W[open!][0]} sub={W[open!][1]} onClose={() => setOpen(null)}><Body/></Sheet>}</div>;
}
