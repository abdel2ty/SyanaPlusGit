import { useEffect, useState } from 'react';
import { db } from './db';
// `*` on purpose: the public row also carries the warranty and reward settings, and it keeps working before those migrations are run (the extra fields just keep their defaults).
export function useShop() {
  const [shop,set] = useState<any>({ contact_name: 'محمد', whatsapp: '01012857997', warranty_days: 0, warranty_soon_days: 14, warranty_cover: 'نفس العطل ونفس القطعة', reward_kind: 'discount', reward_value: 0, point_value: 1 });
  useEffect(() => { db.from('shop_settings').select('*').single().then(({data}) => data && set((s:any) => ({ ...s, ...data }))); }, []);
  return shop;
}
