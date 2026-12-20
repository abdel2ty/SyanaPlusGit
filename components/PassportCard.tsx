'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { LuBadgeCheck, LuQrCode, LuShare2 } from 'react-icons/lu';
import { db, wa } from '@/lib/db';
import { toast } from '@/lib/fx';
import { passportShare } from '@/lib/msgs';
const QrSvg = dynamic(() => import('./QrSvg'), { ssr: false, loading: () => <span className="px-qr-ld">ثانية…</span> });

/** Customer tracking page: the device passport link, the QR, and the privacy switch. `p` comes from track_passport. */
export default function PassportCard({ p, refNo, token, device, onChange }: { p: any; refNo: string; token: string; device: string; onChange: (p: any) => void }) {
  const [qr, setQr] = useState(false), [busy, setBusy] = useState(false), [sure, setSure] = useState(false), t = useRef<any>(null);
  useEffect(() => { if (!sure) return; t.current = setTimeout(() => setSure(false), 4000); return () => clearTimeout(t.current); }, [sure]);
  if (!p?.ok) return null;
  const link = `${location.origin}/passport?t=${p.token}`;
  const set = async (on: boolean, rotate = false) => { setBusy(true); const { data, error } = await db.rpc('set_passport_public', { p_ref: refNo, p_token: token, p_on: on, p_rotate: rotate }); setBusy(false);
    if (error || !data?.ok) return toast('معرفناش نغيّر الإعداد، جرّب تاني', false); onChange(data); toast(rotate ? 'اللينك القديم اتلغى وفيه لينك جديد' : on ? 'الجواز شغال' : 'الجواز اتقفل'); };
  const share = async () => { const text = passportShare(device, link); try { if (navigator.share) return void await navigator.share({ text }); } catch { return; } open(wa('', text), '_blank'); };
  return <section className="tk2-card px-pass" aria-label="جواز الجهاز">
    <p className="px-w-h"><LuBadgeCheck aria-hidden="true"/><b>جواز جهازك</b><span>{p.public ? 'شغال' : 'مقفول'}</span></p>
    <p>سجل صيانة جهازك عندنا ({p.repairs} تصليحة). لو هتبيع الجهاز، اعرضه على المشتري وهيشوف إنه اتصلّح عند ناس موثوقة. <b>مفيش فيه اسمك ولا رقمك ولا الأسعار.</b></p>
    {p.public && <>
      <div className="px-row"><Link className="px-btn main" href={`/passport?t=${p.token}&buyer=1`}>اعرض الجهاز للمشتري</Link>
        <Link className="px-btn" href={`/passport?t=${p.token}`}>افتح الجواز</Link></div>
      <div className="px-row"><button type="button" className="px-btn" onClick={share}><LuShare2 aria-hidden="true"/>شارك اللينك</button>
        <button type="button" className="px-btn" aria-expanded={qr} onClick={() => setQr(v => !v)}><LuQrCode aria-hidden="true"/>{qr ? 'اخفي QR' : 'QR'}</button></div>
      {qr && <div className="px-qr"><QrSvg text={link} label="رمز QR لجواز الجهاز"/></div>}</>}
    <label className="px-sw"><input type="checkbox" role="switch" checked={!!p.public} disabled={busy} onChange={e => set(e.target.checked)}/><span>{p.public ? 'اللي معاه اللينك يقدر يشوف الجواز' : 'الجواز مقفول، محدش يقدر يفتحه'}</span></label>
    {p.public && <button type="button" className="px-link" disabled={busy} onClick={() => sure ? (setSure(false), set(true, true)) : setSure(true)}>{sure ? 'متأكد؟ كل اللينكات اللي بعتها هتبطل. اضغط تاني' : 'غيّر اللينك (يلغي اللينكات القديمة)'}</button>}
  </section>;
}
