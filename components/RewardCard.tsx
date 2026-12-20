'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuGift, LuQrCode } from 'react-icons/lu';
import { money, wa } from '@/lib/db';
import { referralHello, referralShare } from '@/lib/msgs';
const QrSvg = dynamic(() => import('./QrSvg'), { ssr: false, loading: () => <span className="px-qr-ld">ثانية…</span> });

const unit = (r: any, egp: number) => r.kind === 'points' ? `${Math.round((egp / (r.point_value || 1)) * 100) / 100} نقطة (${money(egp)})` : money(egp);

/** Customer tracking page: reward balance and personal referral code. `r` comes from track_reward. */
export default function RewardCard({ r, shop }: { r: any; shop: any }) {
  const [qr, setQr] = useState(false);
  if (!r?.ok || !(Number(r.balance) > 0 || Number(r.value) > 0 || Number(r.redeemed_here) > 0)) return null;
  const worth = r.kind === 'points' ? `${r.value} نقطة` : money(r.value);
  return <section className="tk2-card px-rw" aria-label="مكافآتك">
    <p className="px-w-h"><LuGift aria-hidden="true"/><b>مكافآتك</b></p>
    {Number(r.balance) > 0 && <p className="px-bal">رصيدك <b><bdi>{unit(r, Number(r.balance))}</bdi></b><small>اطلب من المحل يخصمهم من سعر أي صيانة.</small></p>}
    {Number(r.redeemed_here) > 0 && <p>اتخصم <b><bdi>{money(r.redeemed_here)}</bdi></b> من رصيدك على سعر الجهاز ده.</p>}
    {r.waiting && <p>أول ما تستلم جهازك هتاخد مكافأة الإحالة بتاعتك.</p>}
    {Number(r.value) > 0 && r.code && <>
      <p>كودك: <b className="px-code"><bdi dir="ltr">{r.code}</bdi></b>. لما صاحبك يجيلنا بالكود ويستلم أول جهاز، انتوا الاتنين بتاخدوا {worth}.</p>
      <div className="px-row"><a className="px-btn main" href={wa('', referralShare(r.code, shop.contact_name))} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>ابعت الكود لصاحبك</a>
        <button type="button" className="px-btn" aria-expanded={qr} onClick={() => setQr(v => !v)}><LuQrCode aria-hidden="true"/>{qr ? 'اخفي QR' : 'QR'}</button></div>
      {qr && <div className="px-qr"><QrSvg text={wa(shop.whatsapp, referralHello(r.code))} label="رمز QR يفتح واتساب المحل بكود الإحالة"/><small>صاحبك يمسحه وهيبعتلنا رسالة فيها الكود.</small></div>}</>}
  </section>;
}
