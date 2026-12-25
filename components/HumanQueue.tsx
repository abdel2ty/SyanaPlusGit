'use client';
import { useEffect, useState } from 'react';
import { AR } from '@/lib/db';

export type QRow = {
  ref: string; device: string; work?: string | null; status: string;
  received_at: string; price?: number | null; turn?: number | null;
};

/* ------------------------------------------------------------------ helpers */

export function elapsed(ms: number) {
  const m = Math.max(0, Math.floor(ms / 60000));
  if (m < 1) return 'أقل من دقيقة';
  if (m < 60) return `${m} دقيقة`;
  const h = Math.floor(m / 60), mm = m % 60;
  if (h < 24) return mm ? `${h} ساعة و${mm} دقيقة` : `${h} ساعة`;
  const d = Math.floor(h / 24), hh = h % 24;
  return hh ? `${d} يوم و${hh} ساعة` : `${d} يوم`;
}

export function clock(ts: number) {
  try { return new Date(ts).toLocaleTimeString('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' }); }
  catch { return ''; }
}

/**
 * Speech-bubble line for the customer's own character. Humour only when the queue is moving
 * normally; nothing for price decisions, missing parts, or anything that has been waiting too long.
 */
export function bubbleFor(row: QRow, ahead: number, now: number): string | null {
  const s = row.status;
  if (['ready', 'delivered', 'cancelled', 'awaiting_approval', 'awaiting_parts'].includes(s)) return null;
  const ms = Math.max(0, now - Date.parse(row.received_at));
  const hours = ms / 36e5;
  if (s === 'queued') {
    if (hours > 8) return null;
    if (ahead <= 0) return 'أنا اللي واقف على الشباك! هدخل في ثواني.';
    if (ahead === 1) return 'قدامي واحد بس… فاضل نَفَس!';
    if (ahead <= 3) return `قدامي ${ahead} بس، والدور قرّب أوي.`;
    if (ahead <= 6) return `قدامي ${ahead}، واقفين في الدور بهدوء ومستنيين.`;
    return 'الدور طويل شوية بس ماشي… خدلك كوباية شاي.';
  }
  if (s === 'received' || s === 'diagnosing') {
    if (hours > 6) return null;
    return 'بنبص على جهازك بعناية، هنقولك كل حاجة.';
  }
  if (s === 'in_progress') {
    if (hours > 30) return null;
    return 'جهازك دلوقتي على طاولة العمليات… شغل نضيف إن شاء الله.';
  }
  if (s === 'testing') {
    if (hours > 30) return null;
    return 'بنجرب الجهاز قبل التسليم… لحظة واحدة.';
  }
  return null;
}

/* ------------------------------------------------------------- characters */

const CLOTHES = ['#64748B', '#8A6F5A', '#5E7F72', '#7C6A8F', '#9A7B4F', '#4F6D8A', '#866B6B', '#5B7B7A'];
const SKINS = ['#F1C9A5', '#E3B48C', '#C88E62', '#F4D3B8'];
const HAIRS = ['#2B3644', '#3C2F2A', '#1F2A37', '#4A3B32'];

/** One original flat vector character (not copied from any reference). viewBox 100 × 150. */
function Person({ i, mine }: { i: number; mine?: boolean }) {
  const skin = SKINS[i % SKINS.length], hair = HAIRS[(i * 3 + 1) % HAIRS.length];
  const cloth = mine ? 'var(--brand)' : CLOTHES[i % CLOTHES.length];
  const style = i % 4;
  return <svg viewBox="0 0 100 150" aria-hidden="true" focusable="false">
    <ellipse cx="50" cy="144" rx="25" ry="4.5" fill="rgba(14,38,56,.10)" />
    {/* legs + shoes */}
    <rect x="38" y="102" width="10" height="38" rx="5" fill="#2B3644" />
    <rect x="52" y="102" width="10" height="38" rx="5" fill="#2B3644" />
    <rect x="34" y="137" width="16" height="7" rx="3.5" fill="#1C2632" />
    <rect x="50" y="137" width="16" height="7" rx="3.5" fill="#1C2632" />
    {/* torso */}
    <path d="M30 63 Q30 51 42 48 H58 Q70 51 70 63 L72 106 Q50 112 28 106 Z" fill={cloth} />
    {mine && <path d="M44 49 L50 58 L56 49" fill="none" stroke="rgba(255,255,255,.7)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />}
    {/* arms */}
    <rect x="19" y="57" width="10" height="39" rx="5" fill={cloth} transform="rotate(5 24 57)" />
    <rect x="71" y="57" width="10" height="39" rx="5" fill={cloth} transform="rotate(-5 76 57)" />
    <circle cx="22" cy="97" r="5" fill={skin} />
    <circle cx="78" cy="97" r="5" fill={skin} />
    {/* neck + head */}
    <rect x="45" y="40" width="10" height="11" rx="4" fill={skin} />
    <circle cx="50" cy="30" r="15" fill={skin} />
    {/* hair styles */}
    {style === 0 && <path d="M35 28 Q35 13 50 13 Q65 13 65 28 Q59 21 50 21 Q41 21 35 28 Z" fill={hair} />}
    {style === 1 && <><path d="M35 29 Q34 13 50 13 Q66 13 65 29 Q61 20 50 20 Q39 20 35 29 Z" fill={hair} /><circle cx="50" cy="10.5" r="5" fill={hair} /></>}
    {style === 2 && <path d="M34 32 Q32 12 50 12 Q68 12 66 32 L66 40 Q62 30 60 24 Q50 22 40 24 Q38 30 34 40 Z" fill={hair} />}
    {style === 3 && <><path d="M34 27 Q35 14 50 14 Q65 14 66 27 Z" fill="#0E2638" /><rect x="32" y="25" width="40" height="5" rx="2.5" fill="#0E2638" /></>}
    {/* face */}
    <circle cx="44.5" cy="30" r="1.7" fill="#1F2A37" />
    <circle cx="55.5" cy="30" r="1.7" fill="#1F2A37" />
    <path d="M45.5 36.5 Q50 39.5 54.5 36.5" fill="none" stroke="#1F2A37" strokeWidth="1.6" strokeLinecap="round" />
  </svg>;
}

/* -------------------------------------------------------------------- scene */

const MAX = 7;

export default function HumanQueue({ waiting, mine, onPick }: { waiting: QRow[]; mine: string; onPick: (ref: string) => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(id); }, []);

  const myIdx = waiting.findIndex(r => r.ref === mine);
  type Slot = { r: QRow; d: number; gapAfter?: number };
  let slots: Slot[];
  if (myIdx >= MAX) {
    slots = waiting.slice(0, 6).map((r, i) => ({ r, d: i }));
    slots[5] = { ...slots[5], gapAfter: myIdx - 6 };
    slots.push({ r: waiting[myIdx], d: MAX });
  } else {
    slots = waiting.slice(0, MAX).map((r, i) => ({ r, d: i }));
  }
  // RTL line: the first device in the queue stands next to the counter (right), the rest recede left.
  const pos = (d: number) => ({ l: 70 - d * 8.2, s: 1 - d * 0.075, b: 10 + d * 11 });
  const mySlot = slots.find(x => myIdx < MAX ? x.r.ref === mine : x.d === MAX);
  const mePos = mySlot ? pos(mySlot.d) : null;
  const ahead = myIdx >= 0 ? myIdx : 0;
  const line = mySlot ? bubbleFor(mySlot.r, ahead, now) : null;

  return <div className="hq" role="group" aria-label={`الطابور: ${waiting.length} جهاز. الأقرب للشباك هو الأول.`}>
    <div className="hq-stage">
      <div className="hq-wall" aria-hidden="true">
        <span className="hq-clock" /><span className="hq-poster" />
      </div>
      <div className="hq-floor" aria-hidden="true" />
      <div className="hq-window" aria-hidden="true">
        <span className="hq-window-top">الشباك</span>
        <span className="hq-window-desk" />
      </div>

      {slots.map(({ r, d, gapAfter }, k) => {
        const p = pos(d), isMine = r.ref === mine;
        return <span key={r.ref} className="hq-group">
          <button type="button"
            className={'hq-slot' + (isMine ? ' mine' : '')}
            style={{ ['--l' as any]: p.l + '%', ['--s' as any]: p.s, ['--b' as any]: p.b + 'px', ['--i' as any]: d }}
            aria-pressed={isMine}
            aria-label={`${isMine ? 'جهازك' : 'جهاز في الدور'} — دور ${r.turn ?? k + 1} — ${AR[r.status] ?? r.status}`}
            onClick={() => onPick(r.ref)}>
            {isMine && <i className="hq-halo" aria-hidden="true" />}
            <span className="hq-body"><Person i={d} mine={isMine} /></span>
            {isMine && !line && <span className="hq-tag" aria-hidden="true">دورك</span>}
          </button>
          {gapAfter ? <span className="hq-gap" style={{ ['--l' as any]: (pos(d).l + 4.6) + '%' }} aria-hidden="true">+{gapAfter}</span> : null}
        </span>;
      })}

      {mySlot && line && mePos && <div className="hq-bubble" role="status" aria-live="polite"
        style={{ ['--l' as any]: `clamp(106px, ${mePos.l}%, calc(100% - 106px))`, bottom: (mePos.b + 146 * mePos.s + 6) + 'px' }}>
        <b>دورك</b><span>{line}</span>
      </div>}
    </div>
    <div className="hq-key" aria-hidden="true">
      <span><i className="hq-dot me" />شخصيتك</span>
      <span><i className="hq-dot" />أجهزة في الدور</span>
      <span><i className="hq-dot desk" />الشباك — أول الدور</span>
    </div>
  </div>;
}
