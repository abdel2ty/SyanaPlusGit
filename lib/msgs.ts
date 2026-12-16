// Every ready-made WhatsApp message in one place, so the wording stays consistent and correct.
// Device names are put inside plain parentheses: they stay in order inside an Arabic sentence without invisible control characters.
const hi = 'السلام عليكم، ';
const clean = (s?: string | null) => (s || '').replace(/[\u2066-\u2069\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
/** "جهازي" or "جهازي (iPhone 13)" */
export const mine = (device?: string | null) => { const d = clean(device); return d ? `جهازي (${d})` : 'جهازي'; };
const receipt = (no?: number | string | null) => (no ? ` رقم الإيصال ${no}.` : '');
const egp = (n: any) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' جنيه';

/** A problem in one part: "عندي مشكلة في الشاشة في جهازي (iPhone 13)." */
export const partMsg = (part: string, device?: string | null) => `${hi}عندي مشكلة في ${part} في ${mine(device)}.`;

/** One message per fault page; the sentence changes with the fault so it always reads naturally. */
export const faultMsg = (slug: string, title: string, device?: string | null) => {
  if (slug === 'water') return `${hi}${mine(device)} وقع في المية.`;
  if (slug === 'power') return `${hi}${mine(device)} مش بيفتح.`;
  if (['software', 'bootloop', 'lock', 'data', 'virus'].includes(slug)) return `${hi}${mine(device)} عنده مشكلة سوفتوير (${title}).`;
  return partMsg(title, device);
};

/** The three ready-made questions on the contact tab. */
export const quick = (device?: string | null, no?: number | string | null) => {
  const m = mine(device), r = receipt(no);
  return [
    { label: 'عايز أسأل عن جهازي', text: `${hi}ممكن أسأل عن ${m}؟${r}` },
    { label: 'عايز أعرف تكلفة الإصلاح', text: `${hi}عايز أعرف تكلفة إصلاح ${m}.${r}` },
    { label: 'جهازي جاهز؟ أستلمه إمتى؟', text: `${hi}هل ${m} جاهز للاستلام؟ ممكن أستلمه إمتى؟${r}` },
  ];
};

export const hello = `${hi}ممكن أسأل عن جهازي؟`;

/** Messages the shop sends to a customer. */
export const quoteMsg = (name: string, device: string, amount: any, link: string) =>
  `أهلاً ${clean(name)}، سعر إصلاح جهازك (${clean(device)}) هو ${egp(amount)}.\nللموافقة أو الرفض افتح اللينك ده:\n${link}`;
export const statusMsg = (name: string, device: string, no: number | string, status: string, link: string) =>
  `أهلاً ${clean(name)}، حالة جهازك (${clean(device)}) رقم الإيصال ${no} دلوقتي: ${status}.\nتقدر تتابعه من هنا:\n${link}`;
