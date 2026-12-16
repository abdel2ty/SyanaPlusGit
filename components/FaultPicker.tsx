'use client';
import { LuCpu, LuWrench } from 'react-icons/lu';
import { DIAGS, diagOf } from '@/lib/diagnosis';

// Admin: the technician picks what is wrong after diagnosing. The customer then gets the "see the fault" button.
export default function FaultPicker({ value, busy, onPick }: { value?: string | null; busy: boolean; onPick: (slug: string | null) => void }) {
  const cur = diagOf(value);
  const group = (g: 'hw' | 'sw', title: string, Ic: any) => <div className="fp-group"><h3><Ic aria-hidden="true" />{title}</h3>
    <div className="fp-chips">{DIAGS.filter(d => d.group === g).map(d => <button key={d.slug} type="button" disabled={busy} aria-pressed={value === d.slug}
      className={'fp-chip' + (value === d.slug ? ' on' : '')} onClick={() => onPick(value === d.slug ? null : d.slug)}>{d.label}</button>)}</div></div>;
  return <section className="fp" aria-label="تشخيص العطل">
    <div className="fp-head"><h2>العطل بعد الفحص</h2>
      <p>{cur ? <>العميل بيشوف دلوقتي: <b>{cur.title}</b> ولونه أحمر على الموبايل ثري دي. دوس تاني على نفس العطل عشان تشيله.</> : 'اختار العطل وهيظهر للعميل زرار «شوف العيب بنفسك» فيه القطعة اللي فيها العطل لونها أحمر وشرحه.'}</p></div>
    {group('hw', 'قطعة بايظة', LuWrench)}
    {group('sw', 'سوفتوير', LuCpu)}
  </section>;
}
