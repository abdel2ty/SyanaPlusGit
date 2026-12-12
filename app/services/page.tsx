'use client';
import Link from 'next/link';
import Client from '@/components/Client';
import Anatomy from '@/components/Anatomy';
const FAULTS: [string, string, string][] = [
  ['الشاشة', 'M7 2h10v20H7zM9 6l4 5-3 3 4 4', 'screen'],
  ['البطارية', 'M7 5h10v17H7zM10 2h4v3M13 9l-3 5h4l-3 5', 'battery'],
  ['الشحن', 'M9 2v6M15 2v6M6 8h12v3a6 6 0 01-12 0zM12 17v5', 'charging'],
  ['وقع في المية', 'M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z', 'water'],
  ['الصوت', 'M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 010 6', 'sound'],
  ['مش بيفتح', 'M12 3v9M7 6a8 8 0 1010 0', 'power'],
];
const Icon = ({d}:{d:string}) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} pathLength="1"/></svg>;
export default function Page() {
  return <Client>{({ask,device}) => <div className="page">
    <div className="card o3 c-tiles" data-rv><h2>نوع العطل</h2><p className="sub">دوس على العطل وشوف إيه اللي بيحصل جوّه جهازك.</p><div className="tiles">
          {FAULTS.map(([n,d,slug]) => <Link key={n} data-snd href={'/fault/'+slug}><span><Icon d={d}/></span>{n}</Link>)}</div></div>
    <Anatomy ask={ask} device={device}/></div>}</Client>;
}
