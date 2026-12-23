// One vocabulary for the public queue board and the admin charts.
export const GROUPS = [
  { key: 'check', label: 'الفحص والموافقة', statuses: ['received','diagnosing','awaiting_approval'], color: '#a45f00' },
  { key: 'wait',  label: 'في الطابور',       statuses: ['queued','awaiting_parts'],                 color: '#5d6673' },
  { key: 'work',  label: 'الإصلاح والاختبار', statuses: ['in_progress','testing'],                   color: '#1f5fbf' },
  { key: 'ready', label: 'جاهز للتسليم',     statuses: ['ready'],                                   color: '#137a45' },
] as const;
export const groupOf = (status: string) => GROUPS.find(g => (g.statuses as readonly string[]).includes(status));

// What the admin should do next at each status (used on the dashboard list and the ticket page).
export const NEXT: Record<string,string> = { received:'ابدأ الفحص', diagnosing:'حدد السعر', awaiting_approval:'استنى موافقة العميل', queued:'ابدأ الإصلاح', awaiting_parts:'استنى القطعة', in_progress:'كمّل الإصلاح', testing:'اختبر الجهاز', ready:'سلّم واستلم الفلوس', delivered:'تم', cancelled:'ملغي' };
