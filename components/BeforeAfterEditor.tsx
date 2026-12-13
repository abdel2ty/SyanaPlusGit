'use client';
import { useEffect, useRef, useState } from 'react';
import { LuCamera, LuClipboardPaste, LuImagePlus, LuLink, LuLoader, LuX } from 'react-icons/lu';
import { db, run } from '@/lib/db';
import { okUrl, cld, canUpload, uploadPhoto } from '@/lib/cloud';
import { toast } from '@/lib/fx';
import { Compare } from './Gallery';

// One editor for the before/after photos of a device. Used on the device page and on the "قبل وبعد" page.
function Slot({ label, url, set }: { label: string; url: string; set: (u: string) => void }) {
  const file = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false), [link, setLink] = useState(false), [bad, setBad] = useState(false);
  const pick = async (f?: File | null) => {
    if (!f) return; setBusy(true);
    try { set(await uploadPhoto(f)); setBad(false); } catch { toast('الرفع فشل، جرّب تاني أو حط لينك', false); }
    setBusy(false); if (file.current) file.current.value = '';
  };
  const paste = async () => { try { const t = (await navigator.clipboard.readText()).trim(); if (okUrl(t)) { set(t); setBad(false); } else toast('اللي في الحافظة مش لينك صورة', false); } catch { toast('المتصفح منع اللصق، اكتب اللينك بإيدك', false); } };
  return <div className="ba-slot">
    <div className={'ba-drop' + (url && !bad ? ' has' : '')}>
      {url && !bad ? <img src={cld(url, 400)} alt={label} onError={() => setBad(true)} /> : <span className="ba-ph"><LuImagePlus aria-hidden="true" />{bad ? 'اللينك مش بيفتح' : 'مفيش صورة'}</span>}
      <b className="ba-lbl">{label}</b>
      {busy && <span className="ba-busy"><LuLoader aria-hidden="true" />بيترفع…</span>}
      {url && !busy && <button type="button" className="tab ba-x" aria-label={'مسح صورة ' + label} onClick={() => { set(''); setBad(false); }}><LuX aria-hidden="true" /></button>}
    </div>
    <div className="ba-acts">
      {canUpload && <><input ref={file} type="file" accept="image/*" capture="environment" hidden onChange={e => pick(e.target.files?.[0])} />
        <button type="button" className="tab ba-act main" disabled={busy} onClick={() => file.current?.click()}><LuCamera aria-hidden="true" />{url ? 'غيّر' : 'صوّر / ارفع'}</button></>}
      <button type="button" className="tab ba-act" onClick={paste}><LuClipboardPaste aria-hidden="true" />لصق</button>
      <button type="button" className="tab ba-act" aria-pressed={link} onClick={() => setLink(v => !v)}><LuLink aria-hidden="true" />لينك</button>
    </div>
    {link && <input type="url" inputMode="url" dir="ltr" placeholder="https://res.cloudinary.com/…" value={url} onChange={e => { set(e.target.value); setBad(false); }} />}
  </div>;
}

export default function BeforeAfterEditor({ t, onSaved }: { t: any; onSaved?: () => void }) {
  const [b, setB] = useState<string>(t.photo_before || ''), [a, setA] = useState<string>(t.photo_after || ''), [w, setW] = useState<string>(t.work_done || ''), [show, setShow] = useState<boolean>(!!t.show_in_gallery), [busy, setBusy] = useState(false), [d, setD] = useState<string>(t.gallery_details || '');
  const both = okUrl(b) && okUrl(a);
  const fresh = !(t.photo_before && t.photo_after), done = ['ready', 'delivered'].includes(t.status);
  useEffect(() => { if (fresh && both) setShow(true); }, [both]);
  const save = async () => {
    const bb = b.trim(), aa = a.trim();
    if ((bb && !okUrl(bb)) || (aa && !okUrl(aa))) return toast('اللينك ده مش صحيح', false);
    if (show && (!bb || !aa)) return toast('عشان يظهر للعملاء لازم صورة قبل وصورة بعد', false);
    setBusy(true);
    const ok = await run(db.from('repair_tickets').update({ photo_before: bb || null, photo_after: aa || null, work_done: w.trim() || null, gallery_details: d.trim() || null, show_in_gallery: show }).eq('id', t.id));
    setBusy(false); if (!ok) return;
    if (show && !done) toast('اتحفظ. هيظهر للعملاء أول ما الجهاز يبقى جاهز');
    onSaved?.();
  };
  return <div className="bae">
    <div className="ba-slots"><Slot label="قبل" url={b} set={setB} /><Slot label="بعد" url={a} set={setA} /></div>
    {both && <div className="bae-prev"><small>كده هتظهر للعميل. جرّب حرّك الخط:</small><Compare before={b} after={a} device={t.brand + ' ' + t.model} /></div>}
    <label className="bae-w">اللي اتعمل في الجهاز (بيظهر للعميل)<input value={w} maxLength={140} placeholder="مثال: تغيير شاشة وتنضيف منفذ الشحن" onChange={e => setW(e.target.value)} /></label>
      <label className="bae-w">تفاصيل أكتر (بتظهر لما العميل يفتح «بالتفصيل»)<textarea value={d} rows={5} maxLength={2000} placeholder="اكتب اللي حصل للجهاز، وعملت إيه، وأي نصيحة للعميل" onChange={e => setD(e.target.value)} /></label>
    <label className={'bae-sw' + (show ? ' on' : '')}><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} /><i aria-hidden="true" /><span><b>اعرضه للعملاء في «قبل وبعد»</b><small>{show ? done ? 'ظاهر في صفحة العملاء بعد الحفظ' : 'هيظهر للعملاء لما الجهاز يبقى جاهز' : 'مخفي، العملاء مش شايفينه'}</small></span></label>
    <button type="button" className="bae-save" disabled={busy} onClick={save}>{busy ? 'بيحفظ…' : 'حفظ'}</button>
  </div>;
}
