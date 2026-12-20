'use client';
import { FaWhatsapp } from 'react-icons/fa6';
import { LuBellRing } from 'react-icons/lu';
import { Empty, Loader, PageHero } from '@/components/ui';
import { db, run, useData, all, wa, cairoDay, num, when } from '@/lib/db';
import { reminderMsg } from '@/lib/msgs';
import { diagOf } from '@/lib/diagnosis';

const WINDOW = 14 * 864e5;
// Today's reminders. Nothing is sent from here: «واتساب» only opens wa.me with the ready message; you press send.
export default function Reminders() {
  const [rows, reload] = useData(() => all('reminders', '*,customers(full_name,phone),repair_tickets(no,ref,brand,model)'));
  const [tk] = useData(() => all('repair_tickets', 'id,customer_id,received_at'));
  if (!rows || !tk) return <Loader/>;
  const today = cairoDay(Date.now()), pend = rows.filter((r: any) => r.status === 'pending').sort((a: any, b: any) => a.due_on.localeCompare(b.due_on));
  const due = pend.filter((r: any) => r.due_on <= today), later = pend.length - due.length;
  // Outcome: «returned» = the same customer got a NEW ticket within 14 days after you tapped «تم».
  const sent = rows.filter((r: any) => r.status === 'done' && r.handled_at);
  const back = (r: any) => tk.some((x: any) => x.customer_id === r.customer_id && x.id !== r.ticket_id && Date.parse(x.received_at) > Date.parse(r.handled_at) && Date.parse(x.received_at) <= Date.parse(r.handled_at) + WINDOW);
  const matured = sent.filter((r: any) => Date.parse(r.handled_at) + WINDOW < Date.now()), returned = matured.filter(back).length, waiting = sent.length - matured.length;
  const act = async (id: string, action: string, days = 3) => { if (await run(db.rpc('mark_reminder', { p_id: id, p_action: action, p_days: days }), action === 'done' ? 'تمام، اتسجّلت' : action === 'later' ? 'اتأجلت 3 أيام' : 'اتشالت')) reload(); };
  return <div className="cq list-page"><PageHero plain icon={LuBellRing} title="تذكيرات النهارده" sub={due.length ? `${due.length} عميل محتاج رسالة` : 'مفيش تذكيرات النهارده'}/>
    <div className="todo px-stats"><div><b>{sent.length}</b><span>اتبعتلهم</span></div><div><b>{returned}</b><span>رجعوا خلال 14 يوم{matured.length ? ` من ${matured.length}` : ''}</span></div>
      <div><b>{matured.length ? Math.round((returned / matured.length) * 100) + '%' : '—'}</b><span>نسبة الرجوع{waiting ? ` (${waiting} لسه بنستنى)` : ''}</span></div></div>
    {!due.length && <Empty icon={LuBellRing} title="مفيش تذكيرات النهارده" sub={later ? `فيه ${later} تذكير جاي في الأيام الجاية.` : 'التذكيرات بتتحط تلقائي لما تسلّم جهاز ليه عطل متحدد وليه قاعدة في الإعدادات.'}/>}
    {due.map((r: any) => { const c = r.customers, t = r.repair_tickets, dev = `${t.brand} ${t.model}`;
      return <section className="px-rem" key={r.id}><p><b><bdi>{c.full_name}</bdi></b><small>{diagOf(r.fault)?.title} · <bdi>{dev}</bdi> · جهاز {num(t)} · كان المفروض {r.due_on === today ? 'النهارده' : <bdi>{when(r.due_on + 'T12:00:00Z').split('،')[0]}</bdi>}</small></p>
        <div className="btns"><a className="btn" href={wa(c.phone, reminderMsg(c.full_name, dev, r.fault))} target="_blank" rel="noreferrer"><FaWhatsapp aria-hidden="true"/>واتساب</a>
          <button onClick={() => act(r.id, 'done')}>تم</button><button className="ghost" onClick={() => act(r.id, 'later')}>لاحقًا</button><button className="ghost" onClick={() => act(r.id, 'skip')}>متفعش</button></div></section>; })}
  </div>;
}
