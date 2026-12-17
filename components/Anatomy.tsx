'use client';
import { useEffect, useState } from 'react';
import Blueprint, { NAMES } from './Blueprint';
import { partMsg } from '@/lib/msgs';
const INFO: Record<string,[string,string]> = {
  'الشاشة': ['زجاج اللمس وشاشة العرض.', 'كسر، خطوط، اللمس مش شغال.'],
  'الكاميرا': ['العدسات والفلاش.', 'صورة مشوشة أو سودا.'],
  'البوردة': ['مخ الموبايل: المعالج والذاكرة والشبكة.', 'مش بيفتح، سخونة، مفيش شبكة.'],
  'البطارية': ['مصدر الطاقة بتاع الجهاز.', 'بتفصل بسرعة أو منفوخة.'],
  'السماعة': ['سماعة المكالمات والسماعة الخارجية.', 'الصوت واطي أو مشوش.'],
  'الشحن والمايك': ['منفذ الشحن والمايك وموتور الهزاز.', 'الشحن بيقطع، محدش سامعك.'],
};
const TIPS = ['بلاش تسيب الموبايل في الشمس أو في العربية.', 'لو الموبايل وقع في مية: اقفله وما تشحنوش، وهاته بسرعة.', 'البطارية المنفوخة خطر، ما تضغطش عليها ولا تشحنها.', 'اعمل نسخة من صورك قبل أي صيانة.', 'استخدم شاحن وكابل أصليين، ده بيحمي البطارية وبوردة الشحن.'];
export default function Anatomy({ ask, device }: { ask: (t: string) => string; device: string }) {
  const [on, setOn] = useState(NAMES[0]);
  return <div className="card anatomy" data-rv><h2>موبايلك من جوه</h2><p className="sub">دوس على اسم أي جزء في الرسم.</p>
    <Blueprint active={on} onPick={setOn}/>
    <div className="an-info" key={on}><h3>{on}</h3><p>{INFO[on][0]}</p><small>أعطال شائعة: {INFO[on][1]}</small>
      <a className="pick" href={ask(partMsg(on, device))} target="_blank" rel="noreferrer">اسأل عن {on}</a></div></div>;
}
export function Tip() {
  const [i, setI] = useState(0);
  useEffect(() => { const id = setInterval(() => setI(v => (v + 1) % TIPS.length), 9000); return () => clearInterval(id); }, []);
  return <div className="card tipcard" data-rv><small>نصيحة الفني</small><p key={i} aria-live="polite">{TIPS[i]}</p></div>;
}
