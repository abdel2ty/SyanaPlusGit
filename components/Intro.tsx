'use client';
import { useEffect } from 'react';
import Logo from './Logo';
// Our logo pops in, then the curtain lifts on its own. No buttons.
export default function Intro({ leaving, onEnter }: { leaving: boolean; onEnter: (sound: boolean) => void }) {
  useEffect(() => { const id = setTimeout(() => onEnter(false), 2600); return () => clearTimeout(id); }, []);
  return <div className={'ix' + (leaving ? ' out' : '')} aria-label="صيانة بلس"><i aria-hidden="true"/><div><Logo/></div></div>;
}
