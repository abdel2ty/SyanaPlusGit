'use client';
import { useRef, useState } from 'react';
import { LuCamera, LuLoader, LuX } from 'react-icons/lu';
import { db, run, when, useSoft, waAfter, wa } from '@/lib/db';
import { canUpload, cld, okUrl, uploadPhoto } from '@/lib/cloud';
import { toast } from '@/lib/fx';
import { updateMsg } from '@/lib/msgs';

/** Ticket page: a one-line note + up to 3 photos for the step the device is at. The customer sees it on the tracking page. */
export default function UpdateComposer({ t, num, link }: { t: any; num: number | string; link: string }) {
  const [rows, reload] = useSoft(() => db.from('ticket_updates').select('*').eq('ticket_id', t.id).order('created_at', { ascending: false }), [t.id]);
  const [note, setNote] = useState(''), [photos, setPhotos] = useState<string[]>([]), [busy, setBusy] = useState(false), [up, setUp] = useState(false), [url, setUrl] = useState(''), [del, setDel] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null), key = useRef<string | null>(null);
  const pick = async (files: FileList | null) => {
    if (!files?.length) return; setUp(true);
    for (const f of Array.from(files).slice(0, 3 - photos.length)) { try { const u = await uploadPhoto(f); setPhotos(p => p.length < 3 ? [...p, u] : p); } catch { toast('رفع صورة فشل، جرّب تاني أو حط لينك', false); } }
    setUp(false); if (file.current) file.current.value = '';
  };
  const save = async () => {
    if (!note.trim()) return toast('اكتب سطر للعميل الأول', false) as any;
    setBusy(true); key.current ||= crypto.randomUUID();
    const ok = await run(db.rpc('add_ticket_update', { p_ticket: t.id, p_note: note.trim(), p_photos: photos, p_key: key.current }), 'اتحفظ التحديث وبقى ظاهر للعميل');
    setBusy(false); if (!ok) return false; key.current = null; const n = note.trim(); setNote(''); setPhotos([]); reload(); return n;
  };
  if (rows === undefined) return null;
  return <details className="fold"><summary><span>تحديث للعميل (صور وسطر)</span><em>{(rows ?? []).length || 'جديد'}</em></summary>
    <p className="px-info">اللي بتكتبه والصور بيظهروا للعميل في «مشوار جهازك». ما تكتبش حاجة داخلية.</p>
    <label className="px-lbl">سطر للعميل<input value={note} maxLength={200} onChange={e => setNote(e.target.value)} placeholder="مثال: فتحنا الجهاز ولقينا مياه جوه"/></label>
    <div className="px-ph">{photos.map((p, i) => <span key={i}><img src={cld(p, 160, true)} alt={`صورة ${i + 1}`} width={64} height={64}/><button type="button" className="px-x" aria-label={`مسح صورة ${i + 1}`} onClick={() => setPhotos(photos.filter((_, j) => j !== i))}><LuX aria-hidden="true"/></button></span>)}</div>
    {photos.length < 3 && <div className="btns">
      {canUpload && <><input ref={file} type="file" accept="image/*" multiple hidden onChange={e => pick(e.target.files)}/>
        <button type="button" className="ghost" disabled={up} onClick={() => file.current?.click()}>{up ? <><LuLoader aria-hidden="true"/>بيترفع…</> : <><LuCamera aria-hidden="true"/>صوّر / ارفع (لحد {3 - photos.length})</>}</button></>}
      <input type="url" dir="ltr" inputMode="url" placeholder="أو لينك صورة https://…" aria-label="لينك صورة" value={url} onChange={e => setUrl(e.target.value)} onBlur={() => { if (okUrl(url)) { setPhotos(p => [...p, url.trim()]); setUrl(''); } }}/></div>}
    <div className="btns"><button disabled={busy || up} onClick={save}>حفظ التحديث</button>
      <button className="ghost" disabled={busy || up} onClick={() => waAfter((async () => { const n = note.trim(); if (!(await save())) return null; return wa(t.customers.phone, updateMsg(t.customers.full_name, t.brand + ' ' + t.model, num, n, link)); })())}>حفظ وابعت واتساب</button></div>
    {(rows ?? []).map((u: any) => <div key={u.id} className="logrow px-uprow"><span>{u.note}<small><bdi>{when(u.created_at)}</bdi> · {u.photos?.length || 0} صورة</small></span>
      <button type="button" className="ghost" onClick={async () => { if (del !== u.id) return setDel(u.id); setDel(null); if (await run(db.rpc('delete_ticket_update', { p_id: u.id }), 'اتمسح التحديث')) reload(); }}>{del === u.id ? 'متأكد؟' : 'مسح'}</button></div>)}
  </details>;
}
