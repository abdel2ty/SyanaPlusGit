'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { LuCircleCheck, LuCircleX, LuBell, LuX } from 'react-icons/lu';
import { db, money } from '@/lib/db';
import { notify, toast } from '@/lib/fx';
import { enablePush } from '@/lib/push';

const KEY = 'seenQuotes', HIDE = 'pushPromptOff';
const read = (): string[] | null => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
const write = (v: string[]) => { try { localStorage.setItem(KEY, JSON.stringify(v.slice(-200))); } catch {} };

// Watches for customer replies to a price and keeps each one on screen until it is dismissed.
export default function Decisions() {
  const [list, setList] = useState<any[]>([]), [perm, setPerm] = useState('none'), [hide, setHide] = useState(true);
  useEffect(() => { try { setHide(localStorage.getItem(HIDE) === '1'); } catch { setHide(false); } }, []);
  const told = useRef(new Set<string>());
  useEffect(() => {
    if ('Notification' in window) { setPerm(Notification.permission); enablePush().catch(console.error); }
    const load = async () => {
      const { data } = await db.from('quotations').select('id,amount,status,decided_at,ticket_id,repair_tickets(brand,model)').neq('status', 'pending').order('decided_at', { ascending: false }).limit(30);
      if (!data) return;
      let seen = read();
      if (!seen) { seen = data.map((x: any) => x.id); write(seen!); }
      const fresh = data.filter((x: any) => !seen!.includes(x.id));
      setList(fresh);
      fresh.filter((x: any) => !told.current.has(x.id)).forEach(async (x: any) => {
        told.current.add(x.id);
        const title = x.status === 'approved' ? 'العميل وافق على السعر' : 'العميل رفض السعر';
        const body = `${x.repair_tickets?.brand} ${x.repair_tickets?.model} · ${money(x.amount)}`;
        toast(title, x.status === 'approved'); notify(title);
        // System notification (also works on phones, where it has to go through the service worker).
        try { if (Notification.permission === 'granted') (await navigator.serviceWorker.getRegistration())?.showNotification(title, { body, icon: '/icon-192.png', tag: x.id, data: '/tickets/' + x.ticket_id }); } catch {}
      });
    };
    load(); const id = setInterval(load, 10000); addEventListener('focus', load);
    return () => { clearInterval(id); removeEventListener('focus', load); };
  }, []);
  const done = (id: string) => { write([...(read() || []), id]); setList(l => l.filter(x => x.id !== id)); };
  return <div className="dec" aria-live="polite">
    {perm === 'default' && !hide && <div className="dec-ask"><button type="button" className="tab dec-on" onClick={async () => { const p = await Notification.requestPermission(); setPerm(p); if (p === 'granted') toast(await enablePush().catch(() => false) ? 'التنبيهات اتفعلت على الجهاز ده' : 'التنبيهات متفعلتش، جرّب تاني', true); }}><LuBell aria-hidden="true"/>فعّل تنبيهات ردود العملاء</button>
      <button type="button" className="tab dec-skip" aria-label="مش دلوقتي، متظهرش التنبيه ده تاني" onClick={() => { setHide(true); try { localStorage.setItem(HIDE, '1'); } catch {} }}><LuX aria-hidden="true"/></button></div>}
    {list.map(x => <div key={x.id} className={'dec-item' + (x.status === 'approved' ? '' : ' no')}>
      {x.status === 'approved' ? <LuCircleCheck aria-hidden="true"/> : <LuCircleX aria-hidden="true"/>}
      <Link href={'/tickets/' + x.ticket_id} onClick={() => done(x.id)}><b>{x.status === 'approved' ? 'العميل وافق' : 'العميل رفض'}</b><span><bdi>{x.repair_tickets?.brand} {x.repair_tickets?.model}</bdi> · {money(x.amount)}</span></Link>
      <button type="button" className="tab" onClick={() => done(x.id)}>تمام</button></div>)}
  </div>;
}
