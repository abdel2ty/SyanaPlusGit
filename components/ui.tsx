'use client';
import { useEffect, useState } from 'react';
import Screwdriver3D from './Screwdriver3D';
import LogoMark from './Logo';
import { AR, money } from '@/lib/db';
export const Loader = () => <div className="loader" role="status"><LogoMark className="loader-logo"/><Screwdriver3D/><p>ثانية واحدة…</p></div>;
// Put your logo file at public/logo-light.png, then replace the text with <img src="/logo-light.png" alt="صيانة بلس"/>
export const Logo = () => <LogoMark className="brand"/>;
export function Count({to}:{to:number}) {
  return <>{money(to)}</>;
}
const STAGE: Record<string,number> = {received:0,diagnosing:0,awaiting_approval:1,queued:2,awaiting_parts:2,in_progress:2,testing:2,ready:3,delivered:4};
export function Steps({status}:{status:string}) {
  const at = STAGE[status];
  if (at === undefined) return null;
  return <ol className="steps">{['استلام','السعر','التصليح','جاهز'].map((s,i) => <li key={s} className={i<at?'done':i===at?'now':''}>{s}</li>)}</ol>;
}

// One empty state for lists: icon, a line, and an optional action.
export function Empty({ icon: Ic, title, sub, children }: { icon?: React.ComponentType<any>; title: string; sub?: string; children?: React.ReactNode }) {
  return <div className="zero" role="status">{Ic && <span className="zero-ic"><Ic aria-hidden="true"/></span>}<p><b>{title}</b>{sub && <small>{sub}</small>}</p>{children}</div>;
}

// One header for every public tab, so Queue / Work / Help feel like the same app as the 3D home.
export function PageHero({ icon: Ic, title, sub, children, plain = false }: { icon: React.ComponentType<any>; title: string; sub?: string; children?: React.ReactNode; plain?: boolean }) {
  // plain: no scroll-reveal (the admin has no reveal observer, a hidden header would stay invisible)
  return <header className="phero" {...(plain ? {} : { 'data-rv': '' })}>
    <span className="phero-ic"><Ic aria-hidden="true"/></span>
    <div className="phero-tx"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
    {children && <div className="phero-end">{children}</div>}
  </header>;
}
