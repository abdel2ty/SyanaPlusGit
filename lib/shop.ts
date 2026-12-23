import { useEffect, useState } from 'react';
import { cld } from './cloud';
import { db } from './db';

let cache: any = null;
const ready = new Map<string, Promise<unknown>>(), loaded = new Set<string>();
const preload = (u: string) => {
  if (!ready.has(u)) { const img = new Image(); img.src = u; ready.set(u, img.decode().then(() => loaded.add(u), () => ready.delete(u))); }
  return ready.get(u)!;
};
// The header photo is handed to CSS only after it is fully downloaded, so it never paints in pieces.
export function usePhoto(url?: string) {
  const src = url ? cld(url, 900) : '', [done, setDone] = useState(() => loaded.has(src) ? src : '');
  useEffect(() => { let live = true; if (src) preload(src).then(() => live && setDone(src)); return () => { live = false; }; }, [src]);
  return loaded.has(src) || done === src ? src : '';
}
// `*` on purpose: the public row also carries the warranty and reward settings, and it keeps working before those migrations are run.
export function useShop() {
  const [shop, set] = useState<any>(cache || { contact_name: 'محمد', whatsapp: '01012857997', warranty_days: 0, warranty_soon_days: 14, warranty_cover: 'نفس العطل ونفس القطعة', reward_kind: 'discount', reward_value: 0, point_value: 1 });
  useEffect(() => { if (!cache) try { const old = JSON.parse(localStorage.getItem('shop') || 'null'); if (old) { cache = old; set(old); } } catch {} }, []);
  useEffect(() => { db.from('shop_settings').select('*').single().then(({ data }) => {
    if (!data) return;
    cache = { ...shop, ...data }; set(cache);
    try { localStorage.setItem('shop', JSON.stringify(cache)); } catch {}
    [data.desk_url, data.photo_url].forEach(u => u && preload(cld(u, 900)));
  }); }, []);
  return shop;
}
