'use client';
import { useEffect, useState } from 'react';
import LogoMark from './Logo';
import { money } from '@/lib/db';

export const Loader = () => <div className="loader" role="status" aria-live="polite"><LogoMark className="loader-logo" /><p>ثانية واحدة…</p></div>;

export const Logo = () => <LogoMark className="brand" />;

export function Count({ to }: { to: number }) {
  return <>{money(to)}</>;
}

const STAGE: Record<string, number> = { received: 0, diagnosing: 0, awaiting_approval: 1, queued: 2, awaiting_parts: 2, in_progress: 2, testing: 3, ready: 4, delivered: 4 };

/** Compact 4-step journey used on admin tickets and the public tracking page. */
export function Steps({ status }: { status: string }) {
  const at = STAGE[status];
  if (at === undefined) return null;
  const labels = ['استلام', 'السعر', 'التصليح', 'جاهز'];
  return <ol className="steps" aria-label="مراحل الصيانة">
    {labels.map((s, i) => <li key={s} className={i < at ? 'done' : i === at ? 'now' : ''} aria-current={i === at ? 'step' : undefined}>
      <i aria-hidden="true" /><span>{s}</span>
    </li>)}
  </ol>;
}

// One empty state for lists: quiet icon, a line, and an optional action.
export function Empty({ icon: Ic, title, sub, children }: { icon?: React.ComponentType<any>; title: string; sub?: string; children?: React.ReactNode }) {
  return <div className="zero" role="status">
    {Ic && <span className="zero-ic"><Ic aria-hidden="true" /></span>}
    <p><b>{title}</b>{sub && <small>{sub}</small>}</p>
    {children}
  </div>;
}

// One header for every public tab and admin list page.
export function PageHero({ icon: Ic, title, sub, children, plain = false }: { icon: React.ComponentType<any>; title: string; sub?: string; children?: React.ReactNode; plain?: boolean }) {
  return <header className="phero" {...(plain ? {} : { 'data-rv': '' })}>
    {Ic && <span className="phero-ic"><Ic aria-hidden="true" /></span>}
    <div className="phero-tx"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
    {children && <div className="phero-end">{children}</div>}
  </header>;
}
