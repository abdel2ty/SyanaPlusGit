'use client';
import { useEffect, useState } from 'react';
import { LuDownload } from 'react-icons/lu';
import { toast } from '@/lib/fx';
// The browser offers installation once, so keep the offer across page changes.
let offer: any = null;
if (typeof window !== 'undefined') window.addEventListener?.('beforeinstallprompt', e => { e.preventDefault(); offer = e; });
export default function Install() {
  const [show, setShow] = useState(false);
  useEffect(() => { setShow(!matchMedia('(display-mode: standalone)').matches && !(navigator as any).standalone); }, []);
  if (!show) return null;
  const go = async () => {
    if (!offer) return toast('من قائمة المتصفح اختار «إضافة إلى الشاشة الرئيسية»');
    offer.prompt(); const r = await offer.userChoice; offer = null; if (r?.outcome === 'accepted') setShow(false);
  };
  return <button type="button" className="inst" onClick={go}><LuDownload aria-hidden="true"/>ثبّت التطبيق</button>;
}
