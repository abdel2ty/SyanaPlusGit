'use client';
import { useState } from 'react';
import { num } from '@/lib/db';
import Client from '@/components/Client';
import Queue from '@/components/Queue';
import Offline, { useOnline } from '@/components/Offline';
import { Loader } from '@/components/ui';
const toNum = (v:string) => Number(v.replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g,''));
export default function Page() {
  const [miss,setMiss] = useState(''), online = useOnline();
  return <Client>{({rows,failed,mine,save,at,busy,refresh,ask}) => !online || (failed && !rows) ? <Offline full/> : !rows ? <Loader/> : <Queue rows={rows} mine={mine} save={save} at={at} busy={busy} refresh={refresh} ask={ask} miss={miss} clearMiss={() => setMiss('')}
    find={(e:React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const n = toNum(new FormData(e.currentTarget).get('n') as string); const hit = rows.find(r => num(r) === n); hit ? save(hit.ref) : setMiss(String(n)); }}/>}</Client>;
}
