// Warranty states, mirrored from warranty_state() in supabase/migrations/011_warranty.sql.
export type WState = 'none' | 'pending' | 'active' | 'soon' | 'expired' | 'void';
const DAY = 864e5;
export const daysLeft = (ends?: string | null, now = Date.now()) => (ends ? Math.ceil((Date.parse(ends) - now) / DAY) : 0);
/** State of a ticket row (needs warranty_days, warranty_ends, warranty_void). */
export function wState(t: any, soon = 14, now = Date.now()): WState {
  if (!t || !(t.warranty_days > 0) || !t.warranty_ends) return 'none';
  if (t.warranty_void) return 'void';
  const left = Date.parse(t.warranty_ends) - now;
  return left <= 0 ? 'expired' : left <= soon * DAY ? 'soon' : 'active';
}
export const W_NAME: Record<WState, string> = { none: '', pending: 'الضمان بيبدأ من التسليم', active: 'ضمان ساري', soon: 'الضمان بينتهي قريب', expired: 'الضمان انتهى', void: 'الضمان ملغي' };
/** «باقي ٦٢ يوم على الضمان» (Latin digits, Egyptian plural forms). */
export const countdown = (left: number) => left <= 0 ? 'الضمان بينتهي النهارده' : left === 1 ? 'باقي يوم واحد على الضمان' : left === 2 ? 'باقي يومين على الضمان' : `باقي ${left} ${left <= 10 ? 'أيام' : 'يوم'} على الضمان`;
export const dateAr = (d: string) => new Date(d).toLocaleDateString('ar-EG-u-nu-latn', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', year: 'numeric' });
