// Drawing kit for the phone illustrations. One blue family, light from the top-left, true-to-life layouts.
import React from 'react';
export const C = { ink: '#0b3047', deep: '#135e86', mid: '#2fa5e1', soft: '#8ccdf0', pale: '#d8eefa' };
const stops = (a: [number, string][]) => a.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />);
export const Defs = () => <defs>
  <linearGradient id="pa-glass" x1="0" y1="0" x2="1" y2="1">{stops([[0, '#d9effb'], [1, '#d9effb']])}</linearGradient>
  <linearGradient id="pa-metal" x1="0" y1="0" x2="1" y2="1">{stops([[0, '#c4e0f0'], [1, '#c4e0f0']])}</linearGradient>
  <linearGradient id="pa-board" x1="0" y1="0" x2="1" y2="1">{stops([[0, '#2a82b5'], [1, '#2a82b5']])}</linearGradient>
  <linearGradient id="pa-cell" x1="0" y1="0" x2="1" y2="1">{stops([[0, '#cfe9f8'], [1, '#cfe9f8']])}</linearGradient>
  <linearGradient id="pa-screen" x1="0" y1="0" x2="0" y2="1">{stops([[0, '#14486a'], [1, '#14486a']])}</linearGradient>
  <radialGradient id="pa-lens" cx=".35" cy=".3" r=".9">{stops([[0, '#135e86'], [1, '#135e86']])}</radialGradient>
  <radialGradient id="pa-bulge" cx=".4" cy=".35" r=".8">{stops([[0, '#a9d3ea'], [1, '#a9d3ea']])}</radialGradient>
  <pattern id="pa-px" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="1" height="3" fill="#fff" opacity=".07" /><rect x="1" width="1" height="3" fill="#2fa5e1" opacity=".12" /></pattern>
  <clipPath id="pa-clip"><rect x="6" y="6" width="138" height="298" rx="19" /></clipPath>
  <filter id="pa-sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#0a3c66" floodOpacity=".32" /></filter>
</defs>;

export const Screw = ({ x, y, r = 3.2 }: { x: number; y: number; r?: number }) => <g>
  <circle cx={x} cy={y} r={r} fill="url(#pa-metal)" stroke={C.deep} strokeWidth=".6" />
  <path d={`M${x - r * .6} ${y}H${x + r * .6}M${x} ${y - r * .6}V${y + r * .6}`} stroke={C.deep} strokeWidth=".7" /></g>;
export const Pins = ({ x, y, n, gap = 2.6, w = 1.5, h = 4, c = C.soft }: any) =>
  <g fill={c}>{Array.from({ length: n }, (_, i) => <rect key={i} x={x + i * gap} y={y} width={w} height={h} rx=".4" />)}</g>;
export const Chip = ({ x, y, w, h, label, can, hot, fs = 5.5 }: { x: number; y: number; w: number; h: number; label?: string; can?: boolean; hot?: boolean; fs?: number }) => <g>
  <rect x={x} y={y} width={w} height={h} rx="2.5" fill={hot ? C.deep : C.ink} stroke={hot ? '#fff' : C.soft} strokeWidth={hot ? 1.1 : .7} />
  {can && <path d={`M${x + 2} ${y + h / 3}H${x + w - 2}M${x + 2} ${y + 2 * h / 3}H${x + w - 2}M${x + w / 3} ${y + 2}V${y + h - 2}M${x + 2 * w / 3} ${y + 2}V${y + h - 2}`} stroke={C.soft} strokeWidth=".4" opacity=".55" />}
  <rect x={x + 1.2} y={y + 1.2} width={w - 2.4} height="3" rx="1" fill="#fff" opacity=".18" />
  {label && <text x={x + w / 2} y={y + h / 2 + 2} textAnchor="middle" fontSize={fs} fill={C.pale} fontFamily="monospace">{label}</text>}</g>;

export function Cracks({ cx, cy, seed = 7, len = 150 }: { cx: number; cy: number; seed?: number; len?: number }) {
  let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const rays = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * Math.PI * 2 + rnd() * .4; let x = cx, y = cy, d = `M${cx} ${cy}`; const n = 3 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) { const l = (len / n) * (.6 + rnd() * .8); x += Math.cos(a + (rnd() - .5) * .35) * l; y += Math.sin(a + (rnd() - .5) * .35) * l; d += `L${x.toFixed(1)} ${y.toFixed(1)}`; } return d; }).join('');
  const rings = [16, 36, 60].map(r => { const p = Array.from({ length: 7 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + rnd(); const q = r * (.85 + rnd() * .3); return `${i ? 'L' : 'M'}${(cx + Math.cos(a) * q).toFixed(1)} ${(cy + Math.sin(a) * q).toFixed(1)}`; }); return p.join(''); }).join('');
  return <g fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round"><path d={rays} strokeWidth=".9" /><path d={rings} strokeWidth=".55" opacity=".7" /><circle cx={cx} cy={cy} r="3" fill="#fff" /></g>;
}

// ---- flat parts, all drawn in a 150 x 310 phone footprint ----
export const Display = ({ over }: { over?: React.ReactNode }) => <g>
  <rect width="150" height="310" rx="24" fill="#0a2b40" stroke="url(#pa-metal)" strokeWidth="2.6" />
  <rect x="6" y="6" width="138" height="298" rx="19" fill="url(#pa-screen)" />
  {Array.from({ length: 24 }, (_, i) => <rect key={i} x={15 + (i % 4) * 32} y={50 + Math.floor(i / 4) * 34} width="24" height="24" rx="7" fill={[C.mid, C.soft, C.deep, C.pale][(i * 5 + (i >> 2)) % 4]} opacity={.55 + (i % 3) * .12} />)}
  <rect x="14" y="262" width="122" height="30" rx="14" fill="#fff" opacity=".12" />
  <rect x="52" y="14" width="46" height="12" rx="6" fill="#031620" /><circle cx="88" cy="20" r="3" fill="#0f4a70" />
  <path d="M18 21h14M118 21h12" stroke={C.pale} strokeWidth="2.4" strokeLinecap="round" opacity=".7" />
  <rect x="6" y="6" width="138" height="298" rx="19" fill="url(#pa-px)" />
  <path d="M6 24V6H92L6 150Z" fill="#fff" opacity=".1" /><g clipPath="url(#pa-clip)">{over}</g>
  <rect x="52" y="296" width="46" height="3" rx="1.5" fill={C.pale} opacity=".7" /></g>;

export const BatteryLayer = () => <g>
  <rect width="150" height="310" rx="24" fill="url(#pa-metal)" stroke={C.deep} strokeWidth=".8" />
  <rect x="6" y="6" width="138" height="298" rx="19" fill="#e6f4fb" stroke={C.soft} strokeWidth=".8" />
  <rect x="20" y="68" width="110" height="172" rx="9" fill="url(#pa-cell)" stroke={C.deep} strokeWidth=".9" />
  <rect x="20" y="68" width="110" height="14" rx="9" fill="#fff" opacity=".55" /><path d="M20 90H130" stroke={C.deep} strokeWidth=".5" strokeDasharray="2 2" />
  <rect x="34" y="104" width="62" height="5" rx="2.5" fill={C.deep} opacity=".55" /><rect x="34" y="116" width="82" height="4" rx="2" fill={C.deep} opacity=".35" /><rect x="34" y="126" width="48" height="4" rx="2" fill={C.deep} opacity=".35" />
  {Array.from({ length: 22 }, (_, i) => <rect key={i} x={34 + i * 3.6} y="150" width={i % 3 ? 1.4 : 2.4} height="14" fill={C.deep} opacity=".6" />)}
  <path d="M104 226h12M110 220v12" stroke={C.deep} strokeWidth="2" strokeLinecap="round" /><path d="M34 226h12" stroke={C.deep} strokeWidth="2" strokeLinecap="round" />
  <path d="M60 68V52Q60 44 68 44H98" fill="none" stroke={C.mid} strokeWidth="5" strokeLinecap="round" /><rect x="96" y="38" width="22" height="12" rx="2" fill={C.ink} stroke={C.soft} strokeWidth=".6" /><Pins x={98} y={40} n={6} gap={3.2} h={3} />
  <rect x="22" y="254" width="46" height="36" rx="9" fill="url(#pa-glass)" stroke={C.deep} strokeWidth=".8" /><circle cx="45" cy="272" r="9" fill="none" stroke={C.deep} strokeWidth="1" /><circle cx="45" cy="272" r="3" fill={C.deep} />
  <path d="M80 262H128M80 272H128M80 282H128" stroke={C.soft} strokeWidth="1.4" strokeLinecap="round" />
  {[[14, 14], [136, 14], [14, 296], [136, 296], [14, 156], [136, 156]].map(([x, y]) => <Screw key={x + '-' + y} x={x} y={y} />)}</g>;

export const MainBoard = ({ hot, labels = false }: { hot?: string; labels?: boolean }) => {
  const L = (t: string) => (labels ? t : undefined);
  return <g>
  <rect x="8" y="6" width="136" height="120" rx="10" fill="url(#pa-board)" stroke={C.soft} strokeWidth=".8" />
  <path d="M70 24H76M70 60H96V66M106 30H112M106 56H112V60M50 66V74M78 86H84M112 86H116M30 82V108M60 96H84" fill="none" stroke={C.soft} strokeWidth=".8" opacity=".4" />
  <Chip x={22} y={18} w={48} h={48} label={L("SoC")} can /><Chip x={76} y={18} w={30} h={24} label={L("RAM")} /><Chip x={76} y={46} w={30} h={20} label={L("NAND")} />
  <Chip x={112} y={18} w={26} h={26} label={L("PMIC")} hot={hot === 'pmic'} /><Chip x={112} y={48} w={26} h={18} label={L("CHG")} hot={hot === 'chg'} />
  <Chip x={22} y={74} w={56} h={26} label={L("RF")} can /><Chip x={84} y={74} w={26} h={22} label={L("MDM")} /><Chip x={116} y={74} w={22} h={18} label={L("AUD")} />
  <rect x="84" y="102" width="54" height="10" rx="2" fill={C.ink} stroke={C.soft} strokeWidth=".6" /><Pins x={86} y={104} n={19} gap={2.7} h={6} w={1.2} />
  <rect x="14" y="106" width="36" height="14" rx="2" fill={hot === 'batt' ? C.deep : C.ink} stroke={hot === 'batt' ? '#fff' : C.soft} strokeWidth={hot === 'batt' ? 1.1 : .6} /><Pins x={16} y={108} n={12} gap={2.8} h={6} w={1.3} />
  {[[14, 12], [138, 12], [138, 120], [66, 118]].map(([x, y]) => <Screw key={x + '-' + y} x={x} y={y} r={2.6} />)}</g>;
};
export const SubBoard = () => <g>
  <rect x="12" y="252" width="122" height="50" rx="9" fill="url(#pa-board)" stroke={C.soft} strokeWidth=".8" />
  <rect x="46" y="284" width="58" height="16" rx="8" fill="url(#pa-metal)" stroke={C.deep} strokeWidth=".7" /><rect x="52" y="289" width="46" height="6" rx="2" fill={C.ink} />
  <rect x="104" y="258" width="26" height="22" rx="4" fill={C.ink} stroke={C.soft} strokeWidth=".6" />{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={109 + (i % 4) * 6} cy={264 + Math.floor(i / 3) * 5} r="1.3" fill={C.soft} opacity=".8" />)}
  <Chip x={20} y={260} w={22} h={18} /><circle cx="26" cy="292" r="3" fill={C.ink} stroke={C.soft} strokeWidth=".6" /><Screw x={112} y={292} r={2.6} /></g>;
export const BoardLayer = () => <g>
  <rect width="150" height="310" rx="24" fill="url(#pa-metal)" stroke={C.deep} strokeWidth=".8" /><rect x="6" y="6" width="138" height="298" rx="19" fill="#e6f4fb" stroke={C.soft} strokeWidth=".8" />
  <path d="M24 126V252" stroke={C.mid} strokeWidth="8" /><path d="M24 126V252" stroke="#fff" strokeWidth="1" strokeDasharray="3 3" opacity=".6" />
  <MainBoard labels={false} /><SubBoard /></g>;

export const Lens = ({ cx, cy, r = 13 }: { cx: number; cy: number; r?: number }) => <g>
  <circle cx={cx} cy={cy} r={r} fill="url(#pa-metal)" stroke={C.deep} strokeWidth=".7" /><circle cx={cx} cy={cy} r={r * .78} fill="url(#pa-lens)" />
  <circle cx={cx} cy={cy} r={r * .42} fill="#03121c" /><circle cx={cx - r * .3} cy={cy - r * .3} r={r * .16} fill="#fff" opacity=".85" /></g>;
export const CamLayer = () => <g>
  <rect width="150" height="310" rx="24" fill="url(#pa-metal)" stroke={C.deep} strokeWidth=".8" /><rect x="6" y="6" width="138" height="298" rx="19" fill="#e6f4fb" stroke={C.soft} strokeWidth=".8" />
  <rect x="16" y="16" width="84" height="84" rx="18" fill="#cfeaf8" stroke={C.deep} strokeWidth=".9" />
  <Lens cx={44} cy={44} /><Lens cx={44} cy={76} /><Lens cx={76} cy={60} /><circle cx="82" cy="30" r="4.5" fill="#fff" stroke={C.deep} strokeWidth=".7" /><circle cx="84" cy="88" r="3" fill={C.ink} />
  <path d="M58 100V150Q58 162 70 162H92" fill="none" stroke={C.mid} strokeWidth="6" strokeLinecap="round" /><rect x="90" y="156" width="26" height="12" rx="2" fill={C.ink} stroke={C.soft} strokeWidth=".6" />
  <Lens cx={116} cy={30} r={8} />
  <rect x="34" y="222" width="82" height="26" rx="13" fill="url(#pa-metal)" stroke={C.deep} strokeWidth=".9" /><rect x="42" y="230" width="66" height="10" rx="3" fill={C.ink} /><Pins x={45} y={232} n={20} gap={3} h={6} w={1.3} />
  {Array.from({ length: 15 }, (_, i) => <circle key={i} cx={20 + (i % 5) * 7} cy={266 + Math.floor(i / 5) * 8} r="2.1" fill={C.deep} opacity=".75" />)}
  <rect x="104" y="262" width="30" height="26" rx="6" fill={C.ink} stroke={C.soft} strokeWidth=".6" /><circle cx="119" cy="275" r="7" fill="none" stroke={C.soft} strokeWidth=".8" /></g>;
export const BackLayer = () => <g filter="url(#pa-sh)">
  <rect width="150" height="310" rx="24" fill="url(#pa-glass)" stroke={C.deep} strokeWidth=".9" />
  <rect x="12" y="12" width="68" height="68" rx="17" fill="#fff" opacity=".45" stroke={C.deep} strokeWidth=".8" />
  <Lens cx={34} cy={34} r={10} /><Lens cx={34} cy={60} r={10} /><Lens cx={60} cy={47} r={10} /><circle cx="62" cy="22" r="3.5" fill="#fff" stroke={C.deep} strokeWidth=".6" />
  <circle cx="75" cy="180" r="38" fill="none" stroke={C.deep} strokeWidth=".8" opacity=".35" /><circle cx="75" cy="180" r="28" fill="none" stroke={C.deep} strokeWidth=".8" opacity=".3" />
  <rect x="61" y="172" width="28" height="16" rx="5" fill={C.mid} /><rect x="67" y="166" width="16" height="28" rx="5" fill={C.mid} />
  <path d="M8 40V10Q8 8 10 8H70L8 150Z" fill="#fff" opacity=".35" /></g>;
