'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LuEye, LuEyeOff, LuImageOff, LuPencil, LuX, LuCamera, LuImages } from 'react-icons/lu';
import { Loader, PageHero } from '@/components/ui';
import BeforeAfterEditor from '@/components/BeforeAfterEditor';
import { db, AR, useData, num, run } from '@/lib/db';
import { cld, canUpload } from '@/lib/cloud';
import { groupOf } from '@/lib/stages';

const TABS = [['shown', 'معروض للعملاء'], ['todo', 'محتاج صور'], ['ready', 'جاهز للنشر'], ['all', 'الكل']] as const;
type Tab = typeof TABS[number][0];

// Admin home for the public "قبل وبعد" tab: see what customers see, switch a job on/off, add photos in two taps.
export default function GalleryAdmin() {
  const [tab, setTab] = useState<Tab>('todo'), [edit, setEdit] = useState<any>(null), [q, setQ] = useState(''), [init, setInit] = useState(false), [lim, setLim] = useState(24);
  const [rows, reload] = useData(() => db.from('repair_tickets').select('id,ref,no,brand,model,status,received_at,photo_before,photo_after,work_done,gallery_details,show_in_gallery').in('status', ['in_progress', 'testing', 'ready', 'delivered']).order('received_at', { ascending: false }).limit(150));
  useEffect(() => { const id = new URLSearchParams(location.search).get('edit'); if (id && rows && !init) { setInit(true); setEdit(rows.find((r: any) => r.id === id) || null); } }, [rows, init]);
  if (!rows) return <Loader />;
  const has = (r: any) => !!(r.photo_before && r.photo_after);
  const shown = rows.filter((r: any) => r.show_in_gallery && has(r)), readyPub = rows.filter((r: any) => !r.show_in_gallery && has(r)), todo = rows.filter((r: any) => !has(r));
  const pass = (r: any) => tab === 'all' || (tab === 'shown' ? r.show_in_gallery && has(r) : tab === 'ready' ? !r.show_in_gallery && has(r) : !has(r));
  const list = rows.filter((r: any) => pass(r) && (!q || [num(r), r.brand, r.model].join(' ').toLowerCase().includes(q.toLowerCase())));
  const flip = async (r: any) => { if (await run(db.from('repair_tickets').update({ show_in_gallery: !r.show_in_gallery }).eq('id', r.id))) reload(); };
  const count: Record<Tab, number> = { shown: shown.length, todo: todo.length, ready: readyPub.length, all: rows.length };

  return <div className="gal-admin">
    <PageHero plain icon={LuImages} title="قبل وبعد" sub="اللي العملاء شايفينه في صفحة الشغل."><span className="phero-stat"><b>{shown.length}</b>معروض</span><Link href="/?tab=work" target="_blank" className="ga-live"><LuEye aria-hidden="true" />شوف صفحة العملاء</Link></PageHero>
    {readyPub.length > 0 && <button type="button" className="tab ga-nudge" onClick={() => setTab('ready')}><b>{readyPub.length}</b> جهاز صوره جاهزة ومحتاج بس تضغط «اعرضه». <u>افتحهم</u></button>}
    <div className="seg" role="group" aria-label="التصفية">{TABS.map(([k, n]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => { setTab(k); setLim(24); }}>{n} <em>{count[k]}</em></button>)}</div>
    <input className="search" placeholder="ابحث برقم الإيصال أو الموديل" value={q} onChange={e => { setQ(e.target.value); setLim(24); }} />
    <div className="ga-list">{list.slice(0, lim).map((r: any) => { const c = groupOf(r.status)?.color, ok = has(r);
      return <article key={r.id} className={'ga-card' + (r.show_in_gallery && ok ? ' live' : '')}>
        <button type="button" className="tab ga-thumbs" onClick={() => setEdit(r)} aria-label={'تعديل صور ' + r.brand + ' ' + r.model}>
          {[r.photo_before, r.photo_after].map((u: string | null, i: number) => <span key={i}>{u ? <img src={cld(u, 240)} alt={i ? 'بعد' : 'قبل'} loading="lazy" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} /> : <i><LuCamera aria-hidden="true" /></i>}<b>{i ? 'بعد' : 'قبل'}</b></span>)}
        </button>
        <div className="ga-meta"><b><bdi>{r.brand} {r.model}</bdi></b><small>إيصال {num(r)} · <span className="chip" style={{ borderColor: c }}><i style={{ background: c }} />{AR[r.status]}</span></small>
          {r.work_done && <p>{r.work_done}</p>}</div>
        <div className="ga-act">
          <button type="button" className="tab ga-btn" onClick={() => setEdit(r)}><LuPencil aria-hidden="true" />{ok ? 'تعديل' : 'أضف صور'}</button>
          <button type="button" className={'tab ga-btn sw' + (r.show_in_gallery && ok ? ' on' : '')} disabled={!ok} onClick={() => flip(r)} title={ok ? '' : 'لازم صورة قبل وصورة بعد'}>{r.show_in_gallery && ok ? <><LuEye aria-hidden="true" />معروض</> : <><LuEyeOff aria-hidden="true" />مخفي</>}</button>
        </div></article>; })}
      {!list.length && <div className="empty"><LuImageOff aria-hidden="true" /><p>{tab === 'shown' ? 'لسه مفيش شغل معروض للعملاء.' : 'مفيش أجهزة هنا.'}</p></div>}
    </div>
    {list.length > lim && <button type="button" className="tab ga-more" onClick={() => setLim(n => n + 24)}>عرض المزيد ({list.length - lim})</button>}
    {edit && <div className="sheet" onClick={() => setEdit(null)}><div className="ga-sheet" onClick={e => e.stopPropagation()}>
      <i className="grab" aria-hidden="true" />
      <div className="ga-sh-head"><div><b><bdi>{edit.brand} {edit.model}</bdi></b><small>إيصال {num(edit)}</small></div><button type="button" className="tab ga-close" aria-label="إغلاق" onClick={() => setEdit(null)}><LuX aria-hidden="true" /></button></div>
      <BeforeAfterEditor key={edit.id} t={edit} onSaved={() => { setEdit(null); reload(); }} />
    </div></div>}
  </div>;
}
