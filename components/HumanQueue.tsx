'use client';
import { useEffect, useState } from 'react';
import { AR } from '@/lib/db';
import Figure, { Body } from './Figure';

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

// A faded crowd frames the clearing. It is scenery only: the solid figures are the real queue.
function Crowd({ side }: { side: 'back' | 'front' }) {
  const rows = side === 'back' ? 3 : 2, H = side === 'back' ? 150 : 96;
  return <svg className={'hq-crowd ' + side} viewBox={`0 0 1200 ${H}`} preserveAspectRatio={side === 'back' ? 'xMidYMin slice' : 'xMidYMax slice'} aria-hidden="true" focusable="false">
    <defs>{[0, 1, 2].map(p => <g key={p} id={`hq-${side}-${p}`}><ellipse cx="57" cy="141" rx="28" ry="7" fill="#0b0d12" /><Body pose={p} /></g>)}</defs>
    {Array.from({ length: rows }, (_, row) => Array.from({ length: 36 }, (_, i) => {
      const k = i * 7 + row * 11, x = i * 34 + (row % 2) * 17 + (k % 5) * 2 - 20, y = row * 36 + (k % 3) * 4;
      // the clearing dips in the middle
      const lift = side === 'back' && row === 2 && x > 250 && x < 950;
      return lift ? null : <use key={row + '-' + i} href={`#hq-${side}-${k % 7 === 0 ? 2 : k % 3 === 0 ? 1 : 0}`} transform={`translate(${x} ${y}) scale(.46)`} />;
    }))}
  </svg>;
}

/* -------------------------------------------------------------------- scene */

const MAX = 7;
// The stance belongs to the device, so it stays the same when selected and as the queue moves.
const poseOf = (ref: string) => [...ref].reduce((n, c) => n + c.charCodeAt(0), 0) % 3;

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
  const pos = (d: number) => ({ l: 72 - d * 9, s: 1 - d * 0.075, b: 62 + d * 15 });
  const mySlot = slots.find(x => myIdx < MAX ? x.r.ref === mine : x.d === MAX);
  const mePos = mySlot ? pos(mySlot.d) : null;
  const ahead = myIdx >= 0 ? myIdx : 0;
  const line = mySlot ? bubbleFor(mySlot.r, ahead, now) : null;

  return <div className="hq" role="group" aria-label={`الطابور: ${waiting.length} جهاز. الأقرب للشباك هو الأول.`}>
    <div className="hq-stage">
      <Crowd side="back" />
      <Crowd side="front" />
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
            <span className="hq-body"><Figure pose={poseOf(r.ref)} ink={isMine ? 'var(--brand-bright)' : undefined} shadow={isMine ? 'var(--brand-bright)' : undefined} /></span>
            {isMine && !line && <span className="hq-tag" aria-hidden="true">دورك</span>}
          </button>
          {gapAfter ? <span className="hq-gap" style={{ ['--l' as any]: (pos(d).l + 4.6) + '%' }} aria-hidden="true">+{gapAfter}</span> : null}
        </span>;
      })}

      {mySlot && line && mePos && <div className="hq-bubble" role="status" aria-live="polite"
        style={{ ['--l' as any]: `clamp(106px, ${mePos.l}%, calc(100% - 106px))`, bottom: `calc(${mePos.b + 10}px + var(--fig, 108px) * ${mePos.s})` }}>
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
