'use client';
import { LuPackage, LuTriangleAlert } from 'react-icons/lu';
import { Empty, Loader, PageHero } from '@/components/ui';
import { db, run, values, useData, money } from '@/lib/db';
export default function Parts() {
  const [parts,reload] = useData(() => db.from('parts').select('*').order('name'));
  if (!parts) return <Loader/>;
  return <div className="parts-page cq"><PageHero plain icon={LuPackage} title="المخزن" sub={parts.length + ' صنف'}/><section className="newpart"><h3 aria-level={2}>قطعة جديدة</h3><form onSubmit={async e=>{const f=e.currentTarget; if (await run(db.from('parts').insert(values(e)))) {f.reset(); reload();}}}>
    <label>الكود<input name="sku" autoComplete="off" required/></label><label>الاسم<input name="name" autoComplete="off" required/></label><label>حد التنبيه<input name="min_qty" type="number" inputMode="numeric" min="0" defaultValue="0"/></label><button>إضافة</button></form>
    <small className="hint">لما الكمية توصل لحد التنبيه أو أقل، القطعة بتظهر في نواقص المخزن.</small></section>
    {!parts.length && <Empty icon={LuPackage} title="المخزن فاضي" sub="ضيف أول قطعة من فوق، وبعدها سجّل الشراء عليها."/>}
    <div className="parts-grid">{parts.map((p:any) => { const low = p.qty<=p.min_qty;
      return <section key={p.id} className={'part-card' + (low ? ' low' : '')}>
        <header><b><bdi>{p.name}</bdi></b>{low && <span className="part-low"><LuTriangleAlert aria-hidden="true"/>مخزون منخفض</span>}</header>
        <dl className="part-facts"><div><dt>الكمية</dt><dd><bdi>{p.qty}</bdi></dd></div><div><dt>متوسط التكلفة</dt><dd><bdi>{money(p.avg_cost)}</bdi></dd></div></dl>
        <form onSubmit={async e=>{const f=e.currentTarget, v=values(e); if (await run(db.rpc('move_stock',{p_part:p.id,p_kind:'purchase',p_qty:Number(v.qty),p_unit_cost:Number(v.cost),p_key:crypto.randomUUID()}))) {f.reset(); reload();}}}>
          <label>كمية الشراء<input name="qty" type="number" inputMode="numeric" min="1" required/></label><label>سعر الوحدة<input name="cost" type="number" inputMode="decimal" min="0" step="0.01" required/></label><button>تسجيل شراء</button></form></section>; })}</div></div>;
}
