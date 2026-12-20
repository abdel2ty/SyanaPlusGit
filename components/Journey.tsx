'use client';
import { useState } from 'react';
import { AR, when } from '@/lib/db';
import { Thumb, Lightbox } from './Photo';

/** «مشوار جهازك»: status changes and the shop's progress updates in one list, newest first. */
export default function Journey({ timeline, updates }: { timeline?: any[]; updates?: any[] }) {
  const [big, setBig] = useState<{ src: string; alt: string } | null>(null);
  const ups = updates ?? [];
  const items = [...(timeline ?? []).map((h, i) => ({ k: 's' + i, at: h.at, h })), ...ups.map(u => ({ k: u.id, at: u.at, u }))].sort((a: any, b: any) => Date.parse(b.at) - Date.parse(a.at));
  return <details className="tk2-card" open={ups.length > 0}><summary>مشوار جهازك{ups.length > 0 && <em className="px-n">{ups.length} تحديث</em>}</summary>
    <ol>{items.map((x: any) => x.u
      ? <li key={x.k} className="px-up"><span><b>{x.u.note}</b><small><bdi>{when(x.at)}</bdi></small></span>
          {x.u.photos?.length > 0 && <span className="px-thumbs">{x.u.photos.map((p: string, i: number) => <Thumb key={i} src={p} alt={`صورة ${i + 1}: ${x.u.note}`} onOpen={(src, alt) => setBig({ src, alt })}/>)}</span>}</li>
      : <li key={x.k}><span>{AR[x.h.status]}</span><small><bdi>{when(x.at)}</bdi></small></li>)}</ol>
    <Lightbox photo={big} onClose={() => setBig(null)}/></details>;
}
