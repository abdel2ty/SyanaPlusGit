'use client';
import { useEffect, useState } from 'react';
import { LuWifiOff } from 'react-icons/lu';
export function useOnline() {
  const [on, set] = useState(true);
  useEffect(() => { const f = () => set(navigator.onLine); f(); addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f); }; }, []);
  return on;
}
export default function Offline({ full }: { full?: boolean }) {
  return <div className={'off ' + (full ? 'full' : 'card')} role="status"><span><LuWifiOff aria-hidden="true" /></span><p>مفيش نت. افتح النت عشان تشوف الطابور.</p></div>;
}
