'use client';
import Link from 'next/link';
import { useState } from 'react';
import { LuPiggyBank, LuScale, LuClipboardPlus, LuWrench, LuPackage, LuUsers, LuChartColumn, LuMessageCircle, LuBanknote, LuTrendingUp, LuTrendingDown, LuSmartphone, LuCalendarCheck, LuHandCoins, LuTriangleAlert, LuMinus } from 'react-icons/lu';
import { Loader } from '@/components/ui';
import { TrendChart, Legend, Donut, HBars, compact, type Series } from '@/components/charts';
import { db, money, useData, useSoft, AR, total, all, cairoDay, num } from '@/lib/db';
import { wState } from '@/lib/warranty';
import { useShop } from '@/lib/shop';
import { diagOf } from '@/lib/diagnosis';
import { GROUPS, groupOf, NEXT } from '@/lib/stages';
import { split } from '@/lib/money';
import { RANGES, span, within, delta, bucket, weekdays, type Range } from '@/lib/analytics';

const ACTIONS = [['/tickets/new', 'استلام جهاز', LuClipboardPlus], ['/tickets', 'الصيانة', LuWrench], ['/parts', 'المخزن', LuPackage], ['/customers', 'العملاء', LuUsers], ['/reports', 'التقارير', LuChartColumn], ['/settings', 'الإعدادات', LuMessageCircle]] as const;
const MONEY: Series[] = [{ name: 'الإيراد', color: '#8ecdf7' }, { name: 'الربح', color: '#1b7cb0' }];

function Delta({ pct }: { pct: number | null }) {
  if (pct === null) return <small className="delta flat"><LuMinus aria-hidden="true"/>مفيش مقارنة</small>;
  const Ic = pct >= 0 ? LuTrendingUp : LuTrendingDown;
  return <small className={'delta ' + (pct >= 0 ? 'up' : 'down')}><Ic aria-hidden="true"/>{Math.abs(pct)}% {pct >= 0 ? 'أعلى' : 'أقل'} عن الفترة اللي فاتت</small>;
}

export default function Dashboard() {
  const [range, setRange] = useState<Range>('30');
  const [view, setView] = useState(0), [q, setQ] = useState(''), [stage, setStage] = useState(-1);
  const [t] = useData(() => all('repair_tickets', '*'));
  const [i] = useData(() => all('invoices', '*,repair_tickets(brand,model)'));
  const [p] = useData(() => all('payments', 'ticket_id,amount'));
  const [parts] = useData(() => all('parts', '*'));
  const [qs] = useData(() => all('quotations', 'ticket_id,version,amount,status'));
  const [mv] = useData(() => all('stock_movements', 'ticket_id,qty,unit_cost,kind'));
  const [tc] = useData(() => all('ticket_costs', 'ticket_id,amount'));
  const [st] = useData(() => all('settlements', 'amount'));
  // New features: never block the dashboard (they stay empty until their migration has been run).
  const [claims] = useSoft(() => db.from('warranty_claims').select('id,ticket_id').eq('status', 'new'));
  const [rem] = useSoft(() => db.from('reminders').select('id,due_on').eq('status', 'pending'));
  const [ask] = useSoft(() => db.from('estimate_stats').select('fault,hits,wa,found').gte('day', cairoDay(Date.now() - 30 * 864e5)).limit(1000));
  const shopCfg = useShop();
  if (!t || !i || !p || !parts || !qs || !mv || !tc || !st) return <Loader/>;

  const day = (d: string) => cairoDay(d);
  const first = [...i.map((x: any) => day(x.finalized_at)), ...t.map((x: any) => day(x.received_at))].sort()[0];
  const { from, to, prev } = span(range, first);
  const inv = i.filter((x: any) => within(day(x.finalized_at), from, to));
  const before = prev ? i.filter((x: any) => within(day(x.finalized_at), prev.from, prev.to)) : [];
  const rev = total(inv, 'revenue'), profit = total(inv, 'profit'), mine = total(inv, 'technician_share'), shop = total(inv, 'shop_share');
  const billed = new Set(i.map((x: any) => x.ticket_id));
  const debts = total(i, 'revenue') - total(p.filter((x: any) => billed.has(x.ticket_id)), 'amount');
  const open = t.filter((x: any) => !['delivered', 'cancelled'].includes(x.status)).sort((a: any, b: any) => a.priority - b.priority || Date.parse(a.received_at) - Date.parse(b.received_at));
  const late = open.filter((x: any) => x.expected_at && Date.parse(x.expected_at) < Date.now());
  const low = parts.filter((x: any) => x.qty <= x.min_qty);
  const intake = t.filter((x: any) => within(day(x.received_at), from, to));

  const money_by_time = bucket(inv, x => day(x.finalized_at), [x => Number(x.revenue), x => Number(x.profit)], from, to);
  const intake_by_time = bucket(intake, x => day(x.received_at), [() => 1], from, to);
  const by_day = weekdays(t, x => day(x.received_at), from, to);
  const brands: Record<string, any[]> = {};
  inv.forEach((x: any) => (brands[x.repair_tickets.brand.trim()] ||= []).push(x));
  const brandRows = Object.entries(brands).map(([n, a]) => ({ label: n, value: total(a, 'profit'), note: a.length + ' جهاز' })).sort((a, b) => b.value - a.value).slice(0, 6);
  const slices = GROUPS.map(g => ({ label: g.label, color: g.color, value: open.filter((x: any) => (g.statuses as readonly string[]).includes(x.status)).length }));
  // الحسابات: السعر = تمن القطعة + الربح، والربح = نصيبي + نصيب المحل
  const cost = total(inv, 'direct_cost');
  const costOf: Record<string, number> = {};
  mv.forEach((x: any) => { if (x.ticket_id) costOf[x.ticket_id] = (costOf[x.ticket_id] || 0) + -x.qty * Number(x.unit_cost); });
  tc.forEach((x: any) => { costOf[x.ticket_id] = (costOf[x.ticket_id] || 0) + Number(x.amount); });
  const lastQ: Record<string, any> = {};
  qs.forEach((x: any) => { if (!lastQ[x.ticket_id] || x.version > lastQ[x.ticket_id].version) lastQ[x.ticket_id] = x; });
  const losses = inv.filter((x: any) => Number(x.profit) < 0);
  const lossSum = total(losses, 'profit');
  const wasted = Math.round(t.filter((x: any) => x.status === 'cancelled' && !billed.has(x.id)).reduce((n: number, x: any) => n + Math.max(0, costOf[x.id] || 0), 0) * 100) / 100;
  const expect = open.reduce((a: any, x: any) => { const q = lastQ[x.id]; if (q?.status !== 'approved') return a; const r = split(Number(q.amount), costOf[x.id] || 0, Number(x.technician_pct)); return { n: a.n + 1, mine: a.mine + r.mine, profit: a.profit + r.profit }; }, { n: 0, mine: 0, profit: 0 });
  const owed = total(i, 'technician_share'), got = total(st, 'amount'), remain = Math.round((owed - got) * 100) / 100;
  const tone = !inv.length ? 'none' : mine > 0 ? 'gain' : mine < 0 ? 'loss' : 'even';
  const verdict = { none: 'مفيش أجهزة اتسلّمت في الفترة دي', gain: 'كسبان', loss: 'خسران', even: 'على الصفر' }[tone];
  const avg = inv.length ? profit / inv.length : 0;
  const shopPct = profit > 0 ? Math.round((shop / profit) * 100) : 0;

  const ready = open.filter((x: any) => x.status === 'ready').length, deciding = open.filter((x: any) => ['received','diagnosing','awaiting_approval'].includes(x.status)).length;
  const soonW = t.filter((x: any) => wState(x, shopCfg.warranty_soon_days) === 'soon').length, claimN = (claims ?? []).length, remN = (rem ?? []).filter((x: any) => x.due_on <= cairoDay(Date.now())).length;
  const warr = new Set(t.filter((x: any) => x.is_warranty).map((x: any) => x.id)), warrInv = inv.filter((x: any) => warr.has(x.ticket_id)), warrCost = total(warrInv, 'direct_cost');
  const asked: Record<string, { n: number; wa: number }> = {}; (ask ?? []).forEach((x: any) => { const a = (asked[x.fault] ||= { n: 0, wa: 0 }); a.n += x.hits; a.wa += x.wa; });
  const askRows = Object.entries(asked).map(([f, a]) => ({ label: diagOf(f)?.title ?? f, value: a.n, note: a.wa ? a.wa + ' واتساب' : '' })).sort((a, b) => b.value - a.value).slice(0, 6);
  const todo = [['/tickets?g=ready', ready, 'جاهز للتسليم', ready > 0],['/tickets?g=warranty', claimN, 'ضمان: محتاج فحص', claimN > 0],['/tickets?g=warranty', soonW, 'ضمانات بتنتهي قريب', soonW > 0],['/reminders', remN, 'تذكيرات النهارده', remN > 0], ['/tickets?g=check', deciding, 'محتاج فحص أو قرار', deciding > 0], ['/tickets?g=open', late.length, 'متأخر عن الموعد', late.length > 0], ['/parts', low.length, 'نواقص المخزن', low.length > 0]] as const;

  const week = [6,5,4,3,2,1,0].map(k => { const at = Date.now() - k * 864e5, key = cairoDay(at); return { key, label: new Date(at).toLocaleDateString('ar-EG', { weekday: 'short', timeZone: 'Africa/Cairo' }), n: t.filter((x: any) => day(x.received_at) === key).length }; });
  const top = Math.max(1, ...week.map(d => d.n));

  const shown = open.filter((x: any) => (stage < 0 || (GROUPS[stage].statuses as readonly string[]).includes(x.status)) && `${num(x)} ${x.brand} ${x.model}`.toLowerCase().includes(q.trim().toLowerCase()));

  return <div className="dash ad">
    <header className="ad-head"><div><small>{new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' })}</small><h1>لوحة التحكم</h1></div>
      <Link href="/tickets/new" className="ad-new"><LuClipboardPlus aria-hidden="true"/>استلام جهاز</Link></header>
    <div className="ad-kpis">{([['نصيبي في الفترة', money(mine), true], ['أجهزة مفتوحة', open.length], ['جاهزة للتسليم', ready], ['متأخرة', late.length]] as const).map(([l, v, main]) => <div key={l} className={main ? 'main' : ''}><small>{l}</small><b><bdi>{v}</bdi></b></div>)}</div>
    <div className="ad-links">{ACTIONS.slice(1).map(([h, n, I]) => <Link key={h} href={h}><i><I aria-hidden="true"/></i><span>{n}</span></Link>)}<Link href="/manage"><i><LuCalendarCheck aria-hidden="true"/></i><span>الحجوزات</span></Link></div>
    <div className="seg3" role="tablist">{['الشغل', 'الحسابات', 'التحليلات'].map((n, i) => <button type="button" role="tab" key={n} aria-selected={view === i} onClick={() => setView(i)}>{n}</button>)}</div>

    {view === 0 && <div className="ad-work">
      <section className="panel"><h3 aria-level={2}>محتاج منك</h3>{!todo.filter(x => x[3]).length && <p>كله تمام، مفيش حاجة مستنياك.</p>}
        {todo.filter(x => x[3]).map(([h, n, l]) => <Link key={l} href={h} className="ad-todo"><span>{l}</span><b>{n}</b></Link>)}
        <div className="ad-week" aria-label="استلام آخر ٧ أيام">{week.map(d => <p key={d.key}><i style={{ height: 4 + d.n / top * 44 }}/><small>{d.label}</small></p>)}</div></section>
      <section className="panel"><h3 aria-level={2}>الأجهزة المفتوحة</h3>
        <input className="ad-search" value={q} onChange={e => setQ(e.target.value)} placeholder="دوّر برقم الإيصال أو الموديل" aria-label="دوّر في الأجهزة"/>
        <div className="ad-chips">{['الكل', ...GROUPS.map(g => g.label)].map((n, i) => <button type="button" key={n} aria-pressed={stage === i - 1} onClick={() => setStage(i - 1)}>{n}</button>)}</div>
        {!shown.length && <p>مفيش أجهزة هنا.</p>}
        <div className="open-list">{shown.map((x: any) => { const g = groupOf(x.status), isLate = x.expected_at && Date.parse(x.expected_at) < Date.now(), age = Math.floor((Date.now() - Date.parse(x.received_at)) / 864e5);
          return <Link className="ad-item" data-g={g?.key} key={x.id} href={'/tickets/' + x.id}><span className="num">{num(x)}</span>
            <span><b><bdi>{x.brand} {x.model}</bdi></b><small className={isLate ? 'late' : ''}>{isLate ? 'متأخر عن الموعد' : NEXT[x.status]}</small></span>
            <span><em style={{ background: g?.color + '26' }}>{AR[x.status]}</em><small>{age ? `من ${age} يوم` : 'النهارده'}</small></span></Link>; })}</div></section></div>}

    {view === 1 && <div className="acct cq">
    <div className="dash-sub"><h2>الحسابات</h2><div className="seg" role="group" aria-label="الفترة">{RANGES.map(([k, n]) => <button key={k} type="button" aria-pressed={range === k} onClick={() => setRange(k)}>{n}</button>)}</div></div>
    <section className={'net ' + tone}>
      <div><small>نصيبي الصافي في الفترة</small><b><bdi>{money(mine)}</bdi></b><span className="net-v">{verdict}</span></div>
      <p>{inv.length ? `${inv.length} جهاز اتسلّم` + (inv.length ? `، متوسط ربح الجهاز ${money(avg)}` : '') : 'أول ما تسلّم جهاز هيظهر هنا.'}</p>
    </section>

    <section className="panel flow"><h3><LuScale aria-hidden="true"/>الفلوس راحت فين؟</h3>
      <div className="flow-r"><span>اللي العملاء دفعوه (الإيراد)</span><b><bdi>{money(rev)}</bdi></b></div>
      <div className="flow-r minus"><span>تمن القطع والتكاليف</span><b><bdi>− {money(cost)}</bdi></b></div>
      <div className={'flow-r total' + (profit < 0 ? ' neg' : '')}><span>{profit < 0 ? 'الخسارة' : 'الربح'}</span><b><bdi>{money(profit)}</bdi></b></div>
      <div className="flow-bar" aria-hidden="true"><i style={{ width: profit > 0 ? 100 - shopPct + '%' : '0%' }}/><i className="s" style={{ width: profit > 0 ? shopPct + '%' : '0%' }}/></div>
      <div className="flow-r mine"><span><i className="dot a"/>نصيبي</span><b><bdi>{money(mine)}</bdi></b></div>
      <div className="flow-r shop"><span><i className="dot b"/>نصيب المحل</span><b><bdi>{money(shop)}</bdi></b></div>
      <div className="flow-d"><Delta pct={prev ? delta(profit, total(before, 'profit')) : null}/></div>
    </section>

    <div className="kpis">
      <div className="kpi"><small>الإيراد</small><b>{money(rev)}</b><Delta pct={prev ? delta(rev, total(before, 'revenue')) : null}/></div>
      <div className="kpi"><small>مستحق لي عند المحل</small><b>{money(remain)}</b><small className="delta flat">اتحاسب {money(owed)} · استلمت {money(got)}</small></div>
      <div className="kpi"><small>مديونيات العملاء</small><b>{money(debts)}</b><small className="delta flat">كل الفترات</small></div>
      <div className="kpi"><small>متوقع من المفتوح</small><b>{money(expect.mine)}</b><small className="delta flat">نصيبي من {expect.n} جهاز موافق عليه</small></div>
    </div>

    {(losses.length > 0 || wasted > 0 || warrInv.length > 0) && <section className="panel lossbox"><h3><LuTriangleAlert aria-hidden="true"/>فين بخسر؟</h3>
      {losses.map((x: any) => <Link key={x.id} href={'/tickets/' + x.ticket_id} className="loss-r"><span><bdi>{x.repair_tickets.brand} {x.repair_tickets.model}</bdi>{warr.has(x.ticket_id) && <em className="px-wb work">ضمان</em>}<small>السعر {money(x.revenue)} · التكلفة {money(x.direct_cost)}</small></span><b><bdi>{money(x.profit)}</bdi></b></Link>)}
      {losses.length > 0 && <p className="loss-n">إجمالي خسارة الأجهزة دي: <bdi>{money(lossSum)}</bdi> (بتتخصم من الربح فوق).</p>}
      {warrInv.length > 0 && <p className="loss-n">شغل ضمان اتسلّم في الفترة: <bdi>{warrInv.length}</bdi> جهاز، تكلفته <bdi>{money(warrCost)}</bdi> (من غير إيراد عليه).</p>}
      {wasted > 0 && <p className="loss-n">قطع اتصرفت على أجهزة اتلغت: <bdi>{money(wasted)}</bdi> (مش داخلة في الربح فوق).</p>}</section>}

    </div>}
    {view === 2 && <div className="acct cq">
    <div className="panels">
      <section className="panel span2"><h3>الإيراد والربح</h3><Legend series={MONEY}/><TrendChart data={money_by_time} series={MONEY} unit="ج.م"/></section>
      <section className="panel"><h3>الأجهزة المفتوحة حسب المرحلة</h3><Donut slices={slices} center="جهاز مفتوح"/></section>
      <section className="panel span2"><h3>أجهزة مستلمة ({intake.length})</h3>
        <TrendChart data={intake_by_time} series={[{ name: 'أجهزة مستلمة', color: '#1b7cb0', fmt: (n: number) => String(n) }]} kind="area" height={200}/></section>
      <section className="panel"><h3>الربح حسب الشركة</h3><HBars rows={brandRows} color="#1b1c1f" format={compact}/></section>
      <section className="panel"><h3>أكتر أيام بنستلم فيها</h3><TrendChart data={by_day} series={[{ name: 'أجهزة', color: '#1b7cb0', fmt: (n: number) => String(n) }]} height={190} gap={40}/></section>
      {askRows.length > 0 && <section className="panel"><h3>بيسألوا عن سعر إيه (٣٠ يوم)</h3><HBars rows={askRows} color="#1b1c1f" format={(n: number) => String(n)}/></section>}
      {low.length > 0 && <section className="panel"><h3>نواقص المخزن</h3>{low.map((x: any) => <p key={x.id} className="low"><LuTriangleAlert aria-hidden="true"/><bdi>{x.name}</bdi>: المتاح <bdi>{x.qty}</bdi></p>)}</section>}
    </div>
    </div>}
  </div>;
}
