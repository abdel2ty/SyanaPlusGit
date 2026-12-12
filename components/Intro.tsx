'use client';
import { useEffect, useState } from 'react';
import { LuVolume2, LuVolumeX } from 'react-icons/lu';
import { getPref, setPref, type Pref } from '@/lib/voice';
import Art from './Art';
import Logo from './Logo';
export default function Intro({ leaving, onEnter }: { leaving: boolean; onEnter: (sound: boolean) => void }) {
  const [pref, setP] = useState<Pref>(null);
  useEffect(() => setP(getPref()), []);
  const go = (s: boolean) => { setPref(s ? 'on' : 'off'); onEnter(s); };
  return <div className={'ix' + (leaving ? ' out' : '')} role="dialog" aria-label="مرحبًا">
    <div className="ix-logo"><Logo/></div>
    <Art/>
    <h1>جهازك قدّام عينك<br/>خطوة بخطوة</h1>
    <div className="ix-act">
      <button className="go" data-snd="ok" onClick={() => go(pref !== 'off')}>يلا ندخل</button>
      <button className="quiet" onClick={() => go(pref === 'off')}>{pref === 'off' ? <><LuVolume2 aria-hidden="true"/>ادخل بالصوت</> : <><LuVolumeX aria-hidden="true"/>ادخل من غير صوت</>}</button>
    </div>
  </div>;
}
