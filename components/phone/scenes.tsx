// Fault scenes: what actually happens inside the phone, drawn on a repair-mat panel with numbered call-outs.
import React from 'react';
import { Defs, Display, Cracks, MainBoard, Chip, C } from './parts';
const Pin = ({ n, x, y, tx, ty }: { n: number; x: number; y: number; tx: number; ty: number }) => <g>
  <path d={`M${tx} ${ty}L${x} ${y}`} stroke="#fff" strokeWidth="1.1" /><circle cx={tx} cy={ty} r="2.4" fill="#fff" />
  <circle cx={x} cy={y} r="9" fill="#fff" stroke={C.deep} strokeWidth="1.2" /><text x={x} y={y + 3.6} textAnchor="middle" fontSize="10.5" fontWeight="700" fill={C.deep}>{n}</text></g>;
const Tag = ({ x, y, t, a = 'end' }: { x: number; y: number; t: string; a?: 'end' | 'start' | 'middle' }) => <text x={x} y={y} textAnchor={a} fontSize="8.5" fontWeight="600" fill="#fff">{t}</text>;
// Layer name, sitting right beside its slab.
const Lbl = ({ y, t }: { y: number; t: string }) => <text x="284" y={y} dominantBaseline="central" fontSize="10" fontWeight="600" fill="#fff">{t}</text>;
const Slab = ({ y, h = 8, fill = 'url(#pa-glass)', x = 178, w = 96 }: any) => <rect x={x} y={y} width={w} height={h} rx="2.5" fill={fill} stroke={C.deep} strokeWidth=".8" />;
const Lint = ({ x, y }: { x: number; y: number }) => <g fill="#9cc3d8" stroke="#5d8fab" strokeWidth=".6">{[[0, 0, 9], [10, 3, 8], [20, -1, 10], [30, 4, 8], [14, 9, 8], [26, 10, 7], [6, 8, 6]].map(([dx, dy, r], i) => <circle key={i} cx={x + dx} cy={y + dy} r={r} />)}</g>;
const Drop = ({ x, y, r = 6 }: { x: number; y: number; r?: number }) => <g><path d={`M${x} ${y - r * 1.5}Q${x + r * 1.1} ${y - r * .1} ${x + r} ${y + r * .3}A${r} ${r} 0 1 1 ${x - r} ${y + r * .3}Q${x - r * 1.1} ${y - r * .1} ${x} ${y - r * 1.5}Z`} fill="#bfe8ff" stroke="#fff" strokeWidth="1" opacity=".92" /><ellipse cx={x - r * .35} cy={y + r * .2} rx={r * .22} ry={r * .38} fill="#fff" /></g>;
const Frame = ({ title, children }: { title: string; children: React.ReactNode }) => <svg className="fart pa" viewBox="0 0 360 300" role="img" aria-label={title}>
  <Defs /><rect width="360" height="300" rx="20" fill="#56b6ea" /><rect x="7" y="7" width="346" height="286" rx="15" fill="#3b9fd8" stroke="#a9dcf7" strokeWidth="1.2" />
  <text x="180" y="25" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{title}</text>{children}</svg>;

const SCENES: Record<string, () => React.ReactElement> = {
  screen: () => <Frame title="الشاشة: طبقات الكسر">
    <g transform="translate(24 38) scale(.8)" filter="url(#pa-sh)"><Display over={<g><rect x="40" y="130" width="24" height="165" fill="#000" opacity=".6" /><path d="M72 130V295M80 130V295M86 130V295" stroke="#55b7e8" strokeWidth="1.4" /><path d="M96 130V295" stroke="#fff" strokeWidth="1" /><Cracks cx={95} cy={96} /></g>} /></g>
    <Slab y={62} h={12} /><path d="M212 62l6 5-5 3 7 4M246 62l-4 6 6 2-3 4" stroke="#fff" strokeWidth="1.1" fill="none" />
    <Slab y={96} h={5} fill="#d8eefa" /><path d="M178 99H274" stroke={C.deep} strokeDasharray="2 2" strokeWidth=".6" />
    <Slab y={124} h={8} fill="#cfeaf8" />{Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${184 + i * 8.2} 124V132`} stroke={C.deep} strokeWidth=".7" />)}
    <Slab y={158} h={16} fill="url(#pa-screen)" />{Array.from({ length: 14 }, (_, i) => <circle key={i} cx={184 + i * 6.6} cy={166} r="2" fill={[C.mid, C.soft, '#fff'][i % 3]} opacity={i > 5 && i < 9 ? .12 : .9} />)}<rect x="220" y="158" width="18" height="16" fill="#000" opacity=".55" />
    <Slab y={196} h={8} fill="url(#pa-metal)" />
    <Lbl y={68} t="زجاج" /><Lbl y={98.5} t="لاصق" /><Lbl y={128} t="حساس لمس" /><Lbl y={166} t="شاشة العرض" /><Lbl y={200} t="هيكل معدني" />
    <Pin n={1} x={242} y={44} tx={232} ty={66} /><Pin n={2} x={162} y={128} tx={188} ty={128} /><Pin n={3} x={162} y={190} tx={220} ty={170} />
  </Frame>,
  battery: () => <Frame title="البطارية المنفوخة: قطاع جانبي">
    <path d="M30 262Q125 288 220 262" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" /><path d="M30 262Q125 288 220 262" fill="none" stroke="url(#pa-glass)" strokeWidth="6" strokeLinecap="round" />
    <rect x="26" y="206" width="8" height="60" rx="3" fill="url(#pa-metal)" /><rect x="216" y="206" width="8" height="60" rx="3" fill="url(#pa-metal)" />
    <path d="M44 236Q44 190 84 190H166Q206 190 206 236Q206 250 166 250H84Q44 250 44 236Z" fill="url(#pa-bulge)" stroke={C.deep} strokeWidth="1.2" /><path d="M60 214Q125 196 190 214" fill="none" stroke="#fff" strokeWidth="2" opacity=".8" />
    {[[82, 226, 7], [112, 218, 9], [150, 228, 8], [176, 220, 6], [128, 238, 5]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#eaf7ff" stroke={C.deep} strokeWidth=".8" opacity=".9" />)}
    <path d="M34 160Q125 130 216 160" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" /><path d="M34 160Q125 130 216 160" fill="none" stroke="url(#pa-glass)" strokeWidth="6" strokeLinecap="round" /><path d="M30 164V206M220 164V206" stroke="#fff" strokeWidth="1" strokeDasharray="3 3" />
    <rect x="52" y="172" width="146" height="10" rx="3" fill="url(#pa-screen)" opacity=".9" />
    <rect x="252" y="52" width="76" height="196" rx="14" fill="url(#pa-bulge)" stroke={C.deep} strokeWidth="1.2" /><rect x="262" y="62" width="56" height="176" rx="10" fill="none" stroke="#fff" strokeWidth="1" opacity=".7" /><rect x="272" y="72" width="36" height="156" rx="8" fill="none" stroke="#fff" strokeWidth="1" opacity=".5" />
    <path d="M290 40v12M274 46v6M306 46v6" stroke="#fff" strokeWidth="3" strokeLinecap="round" /><path d="M262 232l-6 6M318 232l6 6M262 66l-6-6M318 66l6-6" stroke="#fff" strokeWidth="1.4" />
    <Pin n={1} x={66} y={236} tx={77} ty={272} /><Pin n={2} x={236} y={210} tx={206} ty={226} /><Pin n={3} x={110} y={170} tx={112} ty={218} />
  </Frame>,
  charging: () => <Frame title="منفذ الشحن: من جوّه">
    <rect x="40" y="70" width="280" height="104" rx="52" fill="url(#pa-metal)" stroke={C.deep} strokeWidth="1.4" /><rect x="56" y="84" width="248" height="76" rx="38" fill="#031620" />
    <rect x="76" y="108" width="208" height="28" rx="5" fill="url(#pa-metal)" stroke={C.deep} strokeWidth=".8" />
    {Array.from({ length: 12 }, (_, i) => <g key={i}><rect x={84 + i * 16.4} y="112" width="9" height="6" rx="1.4" fill="#e9f7ff" /><rect x={84 + i * 16.4} y="126" width="9" height="6" rx="1.4" fill="#e9f7ff" /></g>)}
    {[3, 4, 9].map(i => <g key={i}><rect x={84 + i * 16.4} y="112" width="9" height="6" rx="1.4" fill="#06202f" /><circle cx={88.5 + i * 16.4} cy="115" r="5" fill="none" stroke="#55b7e8" strokeWidth="1" strokeDasharray="1.5 1.5" /></g>)}
    <Lint x={200} y={118} /><Lint x={246} y={130} />
    <path d="M180 174V196H150" fill="none" stroke={C.soft} strokeWidth="3" /><path d="M220 174V210" stroke={C.soft} strokeWidth="3" />
    <Chip x={100} y={196} w={64} h={40} label="شحن" fs={10} can /><Chip x={190} y={210} w={50} h={26} label="طاقة" fs={9} />
    <path d="M250 236H300" stroke="#fff" strokeWidth="1.6" strokeDasharray="4 4" /><path d="M296 232l6 4-6 4" fill="none" stroke="#fff" strokeWidth="1.6" />
    <Pin n={1} x={226} y={60} tx={232} ty={118} /><Pin n={2} x={96} y={60} tx={116} ty={116} /><Pin n={3} x={84} y={262} tx={120} ty={238} />
    <Tag x={180} y={262} t="كهربا الشحن" a="middle" />
  </Frame>,
  water: () => <Frame title="المية داخل البوردة">
    <g transform="translate(26 30) scale(1.98)"><MainBoard /></g>
    {[[171, 140, 6], [171, 168, 5], [150, 250, 8], [285, 166, 6], [58, 168, 5]].map(([x, y, r], i) => <Drop key={i} x={x} y={y} r={r} />)}
    {[[299, 117], [70, 228]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="15" fill="#d8eefa" opacity=".4" /><circle cx={x} cy={y} r="15" fill="none" stroke="#fff" strokeWidth="1.2" strokeDasharray="2 2.5" />{[[-6, -3], [4, 5], [-2, 7], [7, -7]].map(([a, b], i) => <circle key={i} cx={x + a} cy={y + b} r="2.2" fill="#fff" opacity=".9" />)}</g>)}
    <g transform="translate(250 266)"><circle r="9" fill="#fff" stroke={C.deep} strokeWidth="1.2" /><path d="M-4.5 -4.5L4.5 4.5M4.5 -4.5L-4.5 4.5" stroke="#135e86" strokeWidth="1.8" /></g>
    <Pin n={1} x={334} y={166} tx={291} ty={166} /><Pin n={2} x={334} y={117} tx={305} ty={117} /><Pin n={3} x={334} y={266} tx={259} ty={266} />
  </Frame>,
  sound: () => <Frame title="السماعة والمايك: من جوّه">
    <rect x="40" y="62" width="280" height="16" rx="6" fill="url(#pa-metal)" stroke={C.deep} strokeWidth="1" />
    {Array.from({ length: 16 }, (_, i) => <g key={i}><rect x={50 + i * 17} y="65" width="8" height="10" rx="3" fill="#031620" />{[2, 3, 4, 5, 6, 9, 10, 11].includes(i) && <circle cx={54 + i * 17} cy="70" r="3.6" fill="#9cc3d8" stroke="#5d8fab" strokeWidth=".6" />}</g>)}
    {[0, 1, 2].map(i => <path key={i} d={`M${130 + i * 12} ${52 - i * 9}Q180 ${44 - i * 9} ${230 - i * 12} ${52 - i * 9}`} fill="none" stroke="#fff" strokeWidth="1.6" opacity={.8 - i * .22} strokeDasharray={i ? '3 3' : ''} />)}
    <path d="M80 96Q180 150 280 96" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" /><path d="M80 96Q180 150 280 96" fill="none" stroke={C.ink} strokeWidth="5" strokeLinecap="round" />
    <path d="M60 80V150M300 80V150" stroke="#fff" strokeWidth="2" /><rect x="150" y="140" width="60" height="30" rx="4" fill="#cfeaf8" stroke={C.deep} strokeWidth="1" />{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${156 + i * 7} 140V170`} stroke={C.deep} strokeWidth="1.4" />)}
    <rect x="120" y="176" width="120" height="44" rx="6" fill="url(#pa-metal)" stroke={C.deep} strokeWidth="1.2" /><text x="150" y="203" fontSize="14" fontWeight="700" fill={C.deep}>N</text><text x="198" y="203" fontSize="14" fontWeight="700" fill={C.ink}>S</text>
    <path d="M60 150H120V220H240V150H300" fill="none" stroke="#fff" strokeWidth="2" /><rect x="60" y="226" width="240" height="8" rx="3" fill="#cfeaf8" stroke={C.deep} strokeWidth=".8" />
    <circle cx="312" cy="258" r="16" fill="url(#pa-metal)" stroke={C.deep} strokeWidth="1" /><circle cx="312" cy="258" r="10" fill="#031620" />{Array.from({ length: 7 }, (_, i) => <circle key={i} cx={306 + (i % 3) * 6} cy={253 + Math.floor(i / 3) * 5} r="1.4" fill={i % 2 ? '#9cc3d8' : C.soft} />)}
    <Pin n={1} x={332} y={50} tx={196} ty={70} /><Pin n={2} x={30} y={118} tx={118} ty={113} /><Pin n={3} x={30} y={200} tx={120} ty={198} />
    <Tag x={290} y={284} t="فتحة المايك" a="middle" />
  </Frame>,
  power: () => <Frame title="مش بيفتح: مسار الطاقة">
    <g transform="translate(22 24) scale(2)"><MainBoard hot="pmic" /></g>
    <path d="M86 236V226H150V160H241V86H246" fill="none" stroke="#fff" strokeWidth="2.4" strokeDasharray="7 5" strokeLinejoin="round" />
    <g transform="translate(196 160)"><circle r="9" fill="#fff" stroke={C.deep} strokeWidth="1.4" /><path d="M-4.5 -4.5L4.5 4.5M4.5 -4.5L-4.5 4.5" stroke="#135e86" strokeWidth="2" strokeLinecap="round" /></g>
    <path d="M276 66l-8 13h6l-3 11 9-14h-6Z" fill="#fff" stroke={C.deep} strokeWidth=".8" />
    <Pin n={1} x={334} y={86} tx={299} ty={86} /><Pin n={2} x={334} y={166} tx={206} ty={160} /><Pin n={3} x={334} y={266} tx={124} ty={262} />
  </Frame>,
};
export default function FaultArt({ kind }: { kind: string }) { const S = SCENES[kind]; return S ? S() : null; }
