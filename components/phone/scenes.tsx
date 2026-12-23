// Fault drawings: a technical exploded view, the affected layer lit, with numbered call-outs matching the legend.
import React from 'react';
const LINE = '#5c7186', HOT = '#4fc3ff', BAD = '#ff6b5e';
const ORDER = ['الزجاج', 'الشاشة', 'البطارية', 'البوردة', 'الضهر'];
const P = ({ d, c = HOT, w = 1.2 }: { d: string; c?: string; w?: number }) => <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round"/>;
const dots = (list: number[][], r: number, c: string) => list.map(([x, y]) => <circle key={x + ',' + y} cx={x} cy={y} r={r} fill={c}/>);
// Drawn in the flat coordinates of one plate (-50..50 by -92..92); pins are [x, y] on the same plate.
const SCENES: Record<string, { layer: number; title: string; art: React.ReactNode; pins: number[][] }> = {
  screen: { layer: 0, title: 'طبقات الشاشة', pins: [[10, -40], [-28, 20], [22, 55]], art: <><P d="M10-40L-12-64L-44-72M10-40L42-58M10-40L30-6L46 4M10-40L-18-14L-46-10M10-40L2 30L18 88M2 30L-30 52L-48 80" c="#fff" w={.9}/><ellipse cx="22" cy="55" rx="16" ry="22" fill={BAD} opacity=".75"/></> },
  battery: { layer: 2, title: 'خلية البطارية', pins: [[0, -10], [-24, -62], [24, 58]], art: <><rect x="-34" y="-62" width="68" height="124" rx="8" fill="#12314a" stroke={HOT}/><ellipse cx="0" cy="-4" rx="30" ry="46" fill={BAD} opacity=".28" stroke={BAD}/><P d="M-12-62v-12h24v12M-18 38h36M-18 46h24"/></> },
  charging: { layer: 3, title: 'منفذ الشحن', pins: [[0, 78], [-22, 62], [26, 40]], art: <><rect x="-20" y="68" width="40" height="20" rx="8" fill="#0d1621" stroke={HOT}/><P d="M-13 74v8M-7 74v8M-1 74v8M5 74v8M11 74v8"/>{dots([[-10, 70], [-4, 66], [4, 71], [9, 65], [-16, 64]], 2.4, BAD)}<P d="M0 68V30H28V-20"/></> },
  water: { layer: 3, title: 'أثر المية على البوردة', pins: [[-20, -48], [18, 6], [-14, 56]], art: <><rect x="-32" y="-66" width="40" height="40" rx="4" fill="#12314a" stroke={HOT}/><rect x="4" y="-14" width="30" height="30" rx="4" fill="#12314a" stroke={HOT}/><P d="M-12-26v40h16M-32 20h24v44"/><path d="M-30 40q20-22 34 0t30 22q-8 24-36 18t-28-40z" fill={HOT} opacity=".3"/>{dots([[18, 6], [24, 14], [12, 16], [-14, 56], [-6, 62], [-22, 50]], 2.6, BAD)}</> },
  power: { layer: 3, title: 'دايرة الطاقة', pins: [[-14, -40], [20, 14], [-18, 58]], art: <><rect x="-30" y="-56" width="34" height="34" rx="4" fill="#3a1b1d" stroke={BAD}/><rect x="6" y="0" width="30" height="30" rx="4" fill="#12314a" stroke={HOT}/><rect x="-32" y="46" width="28" height="24" rx="4" fill="#12314a" stroke={HOT}/><P d="M-12-22v36h18M20 30v28H-4"/><P d="M-14-68v-10M-40-40h-6M10-40h8" c={BAD}/></> },
  sound: { layer: 3, title: 'السماعة والصوت', pins: [[0, 72], [-24, 54], [8, -20]], art: <><rect x="-34" y="58" width="68" height="28" rx="12" fill="#12314a" stroke={HOT}/>{dots([-24, -16, -8, 0, 8, 16, 24].flatMap(x => [[x, 68], [x, 77]]), 2, HOT)}{dots([[-20, 66], [-9, 75], [-24, 80]], 3.4, BAD)}<P d="M0 58V-20h24"/><P d="M-14 94q14 8 28 0M-24 100q24 14 48 0" c={LINE}/></> },
};
export default function FaultArt({ kind }: { kind: string }) {
  const s = SCENES[kind]; if (!s) return null;
  // isometric projection of a plate point, for the pins and labels that must stay upright
  const top = (i: number) => (i === s.layer ? 150 : i < s.layer ? 150 - 78 - (s.layer - 1 - i) * 13 : 150 + 58 + (i - s.layer - 1) * 20);
  const iso = (x: number, y: number) => [180 + .866 * x - .866 * y, top(s.layer) + .42 * x + .42 * y];
  return <svg className="fart" viewBox="0 -60 360 390" role="img" aria-label={s.title}>
    <rect y="-60" width="360" height="390" rx="22" fill="#0d1621"/>
    <text x="180" y="-34" textAnchor="middle" fontSize="14" fontWeight="700" className="fa-t" style={{ fill: '#fff' }}>{s.title}</text>
    {[4, 3, 2, 1, 0].map(i => { const on = i === s.layer; return <g key={i}>
      <g transform={`translate(180 ${top(i)}) matrix(.866 .42 -.866 .42 0 0)`}>
        <rect x="-50" y="-92" width="100" height="184" rx="14" transform="translate(5 5)" fill="#05090e"/>
        <rect x="-50" y="-92" width="100" height="184" rx="14" fill={on ? '#14283b' : '#111e2c'} fillOpacity={on ? 1 : .55} stroke={on ? HOT : LINE} strokeWidth={on ? 1.4 : .8}/>
        {on && s.art}
      </g>
      <text x="348" y={top(i) + 3} textAnchor="start" direction="rtl" fontSize="11" fontWeight="600" className={on ? 'fa-on' : 'fa-dim'} style={{ fill: on ? HOT : '#8496a8' }}>{ORDER[i]}</text>
    </g>; })}
    {s.pins.map(([x, y], n) => { const [px, py] = iso(x, y), lx = 34, ly = 90 + n * 62; return <g key={n}>
      <P d={`M${lx} ${ly}H${lx + 26}L${px} ${py}`} c="#ffffff99" w={.8}/><circle cx={px} cy={py} r="2.6" fill="#fff"/>
      <circle cx={lx} cy={ly} r="11" fill="#fff"/><text x={lx} y={ly + 4} textAnchor="middle" fontSize="11" fontWeight="700" className="fa-n" style={{ fill: '#0d1621' }}>{n + 1}</text></g>; })}
  </svg>;
}
