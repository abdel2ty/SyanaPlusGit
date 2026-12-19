'use client';
import { createClient } from '@supabase/supabase-js';
import { toast } from './fx';
import { useCallback, useEffect, useState } from 'react';
export const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
export const AR: Record<string,string> = {received:'استلمناه',diagnosing:'بيتفحص',awaiting_approval:'مستني الموافقة',queued:'في الطابور',awaiting_parts:'مستني قطعة غيار',in_progress:'بيتصلح',testing:'بنجربه',ready:'جاهز للتسليم',delivered:'اتسلّم',cancelled:'اتلغى',pending:'مستنية',approved:'موافق عليه',rejected:'مرفوض'};
// Wrap free text (device names, IMEI, phones) so Arabic/English/digits never reorder the sentence around them.
export const iso = (s:any) => '\u2068' + s + '\u2069';
// 1,250.00 ج.م — grouped thousands, Latin digits (same as the rest of the UI). A negative amount gets a left-to-right mark so the minus sign stays in front of the number inside Arabic text.
export const money = (n:any) => { const v = Math.round(Number(n||0)*100)/100; return (v<0 ? '\u200E\u2212' : '') + Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}) + ' ج.م'; };
// Cairo time, Latin digits, no seconds: "19 ديسمبر 2026، 3:22 م".
export const when = (d:string) => new Date(d).toLocaleString('ar-EG-u-nu-latn',{timeZone:'Africa/Cairo',day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit'});
// Search helper: ignores case, extra spaces and Arabic-Indic digits, so "samsung" finds "Samsung" and ٠١٠ finds 010.
export const fold = (s:any) => String(s ?? '').toLowerCase().replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\s+/g,' ').trim();
const ERR: Record<string,string> = { quotation_not_approved:'لازم العميل يوافق على السعر الأول', invoice_required:'اعمل الفاتورة قبل التسليم', overpayment:'المبلغ أكبر من المتبقي على العميل', invalid_transition:'الخطوة دي مش متاحة في الحالة الحالية', not_ready:'الجهاز لسه مش جاهز', refund_exceeds_paid:'الاسترداد أكبر من المدفوع' };
export async function run(q: PromiseLike<any>, success: string | false = 'تمام، اتعملت') {
  const { data, error } = await q;
  if (error) { console.error(error); const k = Object.keys(ERR).find(x => String(error.message).includes(x)); toast(k ? ERR[k] : 'العملية متمتش: '+error.message,false); return null; }
  if (success) toast(success);
  return data ?? true;
}
export function useData(fn: () => PromiseLike<any>, deps: any[] = []) {
  const [data,set] = useState<any>(null);
  const load = useCallback(async () => { const r = await fn(); if (r.error) toast(r.error.message,false); else set(r.data); }, deps);
  useEffect(() => { load(); }, [load]);
  return [data, load] as const;
}
export const values = (e:any) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)) as any; };
export async function all(table: string, sel = '*') {
  const out: any[] = [];
  for (let i = 0;; i += 1000) {
    const { data, error } = await db.from(table).select(sel).order('id').range(i, i+999);
    if (error) return { data: null, error };
    out.push(...data); if (data.length < 1000) return { data: out, error: null };
  }
}
export const wa = (phone: string, text = '') => 'https://wa.me/' + phone.replace(/\D/g,'').replace(/^0/,'20') + '?text=' + encodeURIComponent(text);
export const total = (a: any[], k: string) => a.reduce((s,x) => s + Math.round(Number(x[k])*100), 0) / 100;
export const cairoDay = (d: string | number) => new Date(d).toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'});
// Short receipt number shown to people; ref and id stay internal.
export const num = (t: any): number => t.no ?? Number(t.ref.slice(3));
