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
    { label: 'عايز أعرف تكلفة الصيانة', text: `${hi}عايز أعرف تكلفة إصلاح ${m}.${r}` },
    { label: 'جهازي جاهز؟ أستلمه إمتى؟', text: `${hi}هل ${m} جاهز للاستلام؟ ممكن أستلمه إمتى؟${r}` },
  ];
};

export const hello = `${hi}ممكن أسأل عن جهازي؟`;

/** Messages the shop sends to a customer. */
export const quoteMsg = (name: string, device: string, amount: any, link: string) =>
  `أهلاً ${clean(name)}، سعر إصلاح جهازك (${clean(device)}) هو ${egp(amount)}.\nللموافقة أو الرفض افتح اللينك ده:\n${link}`;
export const statusMsg = (name: string, device: string, no: number | string, status: string, link: string) =>
  `أهلاً ${clean(name)}، حالة جهازك (${clean(device)}) رقم الإيصال ${no} دلوقتي: ${status}.\nتقدر تتابعه من هنا:\n${link}`;

/** Customer taps «عندي نفس المشكلة تاني»: receipt, device and warranty are already in the message. */
export const claimMsg = (device: string | null | undefined, no: number | string | null | undefined, ends?: string | null, left?: number | null) =>
  `${hi}عندي نفس المشكلة تاني في ${mine(device)}.${receipt(no)} الجهاز عليه ضمان${ends ? ` لحد ${ends}` : ''}${left && left > 0 ? ` (باقي ${left} يوم)` : ''}.`;

/** What the shop sends when a customer is due a reminder (one wording per repair type). Never sent automatically. */
export const reminderMsg = (name: string, device: string, fault: string | null | undefined) => {
  const n = clean(name), d = clean(device), start = `أهلاً ${n}، معاك صيانة بلس.`;
  if (fault === 'battery') return `${start} عدّى فترة على تغيير بطارية جهازك (${d}). تحب تعدّي علينا نطمّن على حالة البطارية؟`;
  if (fault === 'screen') return `${start} فاكرينك بعد تغيير شاشة جهازك (${d}): ركّب زجاج حماية عشان الشاشة الجديدة تفضل سليمة. لو محتاج نركّبه لك، عدّي علينا.`;
  if (fault === 'water') return `${start} عدّى فترة على صيانة جهازك (${d}) بعد المية. تحب تعدّي علينا نتأكد إن مفيش صدا أو مشكلة ظهرت؟`;
  return `${start} بنطمّن على جهازك (${d}) بعد الصيانة. لو فيه أي مشكلة أو عايز تفحصه، عدّي علينا.`;
};

/** Progress update from the shop (note + link to the tracking page where the photos are). */
export const updateMsg = (name: string, device: string, no: number | string, note: string, link: string) =>
  `أهلاً ${clean(name)}، تحديث على جهازك (${clean(device)}) رقم الإيصال ${no}:\n${clean(note)}\nتابع الصور من هنا:\n${link}`;

/** Price estimate page → WhatsApp. `range` is the line the customer saw, or empty when there was no price. */
export const estimateMsg = (device: string, fault: string, range?: string) =>
  range ? `${hi}عايز أصلّح ${fault} في ${mine(device)}. السعر التقريبي اللي ظهرلي: ${range}. عايز أحجز وأعرف السعر النهائي بعد الفحص.`
        : `${hi}عايز أعرف سعر ${fault} في ${mine(device)}. ممكن تقولولي السعر بعد ما تشوفوا الجهاز؟`;

/** A new customer who comes through a referral code. */
export const referralHello = (code: string) => `${hi}جاي من طرف كود إحالة ${code}.`;
/** What a customer forwards to a friend. */
export const referralShare = (code: string, shop: string) => `جرّب صيانة بلس لصيانة الموبايل. لما تكلّم ${clean(shop)} قوله كود الإحالة بتاعي ${code}.`;
/** A buyer asks the shop to confirm a passport. */
export const passportAsk = (device: string, last4?: string | null) => `${hi}بشتري ${mine(device)}${last4 ? ` (آخر 4 أرقام من IMEI: ${last4})` : ''} وعنده جواز جهاز من صيانة بلس. ممكن تأكدولي إنه اتصلّح عندكم؟`;
export const passportShare = (device: string, link: string) => `ده جواز جهازي (${clean(device)}) من صيانة بلس، فيه كل الصيانات اللي اتعملت عليه:\n${link}`;
