'use client';
/*
 * Preview mode — an isolated, in-memory mock of the Supabase client.
 * Selected by lib/db.ts only when NEXT_PUBLIC_PREVIEW=1 or the Supabase env vars are missing.
 * Nothing here ever touches real data; the real client stays untouched when env vars exist.
 */
const MIN = 60e3, HR = 36e5, DAY = 864e5;
const T0 = Date.now();
const iso = (msAgo = 0) => new Date(T0 - msAgo).toISOString();
const cairoDay = (off = 0) => new Date(Date.now() + off * DAY).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const r2 = (n: number) => Math.round(n * 100) / 100;
const clone = (x: any) => JSON.parse(JSON.stringify(x));

/* ------------------------------------------------------------------ images */
// Small flat SVG placeholders so the gallery and passport work offline in preview.
const photo = (title: string, tone: 'before' | 'after', tint: string) => {
  const bg = tone === 'before' ? '#1c2735' : '#eef3fb';
  const fg = tone === 'before' ? '#0e1622' : '#0132ac';
  const screen = tone === 'before' ? '#2b3a4d' : tint;
  const crack = tone === 'before'
    ? '<path d="M118 78 L156 132 L142 170 L176 214 L150 252 M156 132 L198 118 M142 170 L104 186 M176 214 L214 228 M150 252 L128 286" fill="none" stroke="#dfe8f5" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>'
    : '<rect x="118" y="86" width="84" height="14" rx="7" fill="#fff" opacity=".35"/><rect x="118" y="114" width="120" height="10" rx="5" fill="#fff" opacity=".22"/><rect x="118" y="136" width="96" height="10" rx="5" fill="#fff" opacity=".22"/>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" role="img">
    <rect width="400" height="400" fill="${bg}"/>
    <circle cx="330" cy="70" r="90" fill="${tone === 'before' ? '#243247' : '#dbe7ff'}" opacity=".8"/>
    <circle cx="60" cy="340" r="70" fill="${tone === 'before' ? '#243247' : '#e3ecff'}" opacity=".7"/>
    <rect x="136" y="70" width="128" height="262" rx="24" fill="${fg}"/>
    <rect x="144" y="78" width="112" height="246" rx="18" fill="${screen}"/>
    <rect x="180" y="86" width="40" height="7" rx="3.5" fill="${tone === 'before' ? '#1a2535' : '#0132ac'}" opacity=".7"/>
    ${crack}
    <rect x="0" y="352" width="400" height="48" fill="${tone === 'before' ? '#152030' : '#ffffff'}" opacity=".92"/>
    <text x="200" y="382" text-anchor="middle" font-family="Tahoma, sans-serif" font-size="19" font-weight="700" fill="${tone === 'before' ? '#c8d5e6' : '#0e2638'}">${title}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
};

/* -------------------------------------------------------------------- seed */
function seed() {
  const rand = () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));
  const customers: any[] = [
    { id: 'c1', full_name: 'أحمد محمود', phone: '01012345678', referral_code: 'SYP-K3M2', referred_by: null, created_at: iso(190 * DAY) },
    { id: 'c2', full_name: 'منى عبد الرحمن', phone: '01123456789', referral_code: 'SYP-7H9Q', referred_by: null, created_at: iso(120 * DAY) },
    { id: 'c3', full_name: 'كريم حسن', phone: '01234567890', referral_code: 'SYP-2B8N', referred_by: null, created_at: iso(80 * DAY) },
    { id: 'c4', full_name: 'سارة إبراهيم', phone: '01556789012', referral_code: 'SYP-9D4T', referred_by: null, created_at: iso(60 * DAY) },
    { id: 'c5', full_name: 'يوسف طارق', phone: '01098765432', referral_code: 'SYP-5C7X', referred_by: 'c1', referral_linked_at: iso(5 * DAY), created_at: iso(5 * DAY) },
    { id: 'c6', full_name: 'هدى مصطفى', phone: '01277788899', referral_code: 'SYP-6R2W', referred_by: null, created_at: iso(45 * DAY) },
  ];
  const devices: any[] = [
    { id: 'd1', customer_id: 'c1', brand: 'iPhone', model: '13', imei: '356789104512378', passport_token: '12121212-1212-4212-8212-121212121212', passport_public: true, created_at: iso(186 * DAY) },
    { id: 'd2', customer_id: 'c2', brand: 'Samsung', model: 'Galaxy A52', imei: '357811223344551', passport_token: '13131313-1313-4313-8313-131313131313', passport_public: true, created_at: iso(30 * DAY) },
    { id: 'd3', customer_id: 'c3', brand: 'Oppo', model: 'A57', imei: '862233445566771', passport_token: '14141414-1414-4414-8414-141414141414', passport_public: false, created_at: iso(20 * DAY) },
    { id: 'd4', customer_id: 'c4', brand: 'Xiaomi', model: 'Redmi Note 11', imei: '864455667788991', passport_token: '15151515-1515-4515-8515-151515151515', passport_public: false, created_at: iso(10 * DAY) },
    { id: 'd5', customer_id: 'c5', brand: 'iPhone', model: '12', imei: '353322110099887', passport_token: '16161616-1616-4616-8616-161616161616', passport_public: false, created_at: iso(1 * DAY) },
    { id: 'd6', customer_id: 'c6', brand: 'Realme', model: 'C55', imei: '865577889900112', passport_token: '17171717-1717-4717-8717-171717171717', passport_public: false, created_at: iso(1 * DAY) },
    { id: 'd7', customer_id: 'c1', brand: 'Samsung', model: 'Galaxy A32', imei: '357700112233445', passport_token: '26262626-2626-4626-8626-262626262626', passport_public: false, created_at: iso(70 * DAY) },
    { id: 'd8', customer_id: 'c2', brand: 'iPhone', model: '11', imei: '352211009988776', passport_token: '18181818-1818-4818-8818-181818181818', passport_public: true, created_at: iso(48 * DAY) },
    { id: 'd9', customer_id: 'c3', brand: 'Samsung', model: 'Galaxy S21', imei: '352099001761481', passport_token: '19191919-1919-4919-8919-191919191919', passport_public: true, created_at: iso(120 * DAY) },
    { id: 'd10', customer_id: 'c4', brand: 'Huawei', model: 'Nova 9', imei: '866112233445566', passport_token: '20202020-2020-4020-8020-202020202020', passport_public: true, created_at: iso(40 * DAY) },
    { id: 'd11', customer_id: 'c5', brand: 'Samsung', model: 'Galaxy A14', imei: '357744556677889', passport_token: '21212121-2121-4121-8121-212121212121', passport_public: false, created_at: iso(60 * DAY) },
    { id: 'd12', customer_id: 'c6', brand: 'Tecno', model: 'Spark 10', imei: '869988776655443', passport_token: '22222222-2222-4222-8222-222222222222', passport_public: true, created_at: iso(60 * DAY) },
    { id: 'd13', customer_id: 'c5', brand: 'Xiaomi', model: 'Poco M5', imei: '864433221100998', passport_token: '23232323-2323-4232-8232-232323232323', passport_public: false, created_at: iso(5 * DAY) },
  ];

  const phBefore = (n: string) => photo('قبل — ' + n, 'before', '#0e2638');
  const phAfter = (n: string) => photo('بعد — ' + n, 'after', '#167dfd');

  const base = { accessories: '', photo_before: null, photo_after: null, gallery_details: null, show_in_gallery: false, technician_pct: 60, part_tier: null, part_used: null, work_done: null, fault: null, is_warranty: false, parent_ticket_id: null, warranty_days: 0, warranty_start: null, warranty_ends: null, warranty_void: false, warranty_void_reason: null, priority: 1, condition_in: 'سليم ظاهريًا', created_at: iso(0) };
  const tickets: any[] = [
    { ...base, id: 't1', ref: 'SYP1041', no: 1041, customer_id: 'c1', device_id: 'd1', brand: 'iPhone', model: '13', imei: '356789104512378', complaint: 'الشاشة مكسورة بعد وقعة', condition_in: 'الشاشة مكسورة، اللمس شغال', accessories: 'من غير كارتونة', status: 'in_progress', priority: 0, fault: 'screen', public_work: 'تغيير شاشة أصلية واختبار اللمس', part_tier: 'original', part_used: 'شاشة أصلية', received_at: iso(2 * HR), expected_at: iso(-2 * HR), technician_pct: 60, tracking_token: '11111111-1111-4111-8111-111111111111', warranty_days: 30, created_at: iso(2 * HR) },
    { ...base, id: 't2', ref: 'SYP1042', no: 1042, customer_id: 'c2', device_id: 'd2', brand: 'Samsung', model: 'Galaxy A52', imei: '357811223344551', complaint: 'مش بيشحن إلا بوضع معين', status: 'awaiting_approval', fault: 'charging', public_work: 'فحص منفذ الشحن', received_at: iso(3 * HR), expected_at: iso(-6 * HR), tracking_token: '22222222-2222-4222-8222-222222222222', warranty_days: 30, created_at: iso(3 * HR) },
    { ...base, id: 't3', ref: 'SYP1043', no: 1043, customer_id: 'c3', device_id: 'd3', brand: 'Oppo', model: 'A57', imei: '862233445566771', complaint: 'البطارية بتخلص بسرعة', status: 'queued', fault: 'battery', public_work: 'تغيير البطارية', part_tier: 'premium', part_used: 'بطارية أصلية', received_at: iso(5 * HR), expected_at: iso(-1 * DAY), tracking_token: '33333333-3333-4333-8333-333333333333', warranty_days: 90, created_at: iso(5 * HR) },
    { ...base, id: 't4', ref: 'SYP1044', no: 1044, customer_id: 'c4', device_id: 'd4', brand: 'Xiaomi', model: 'Redmi Note 11', imei: '864455667788991', complaint: 'الشاشة سودا والجهاز شغال', status: 'awaiting_parts', fault: 'screen', public_work: 'بانتظار شاشة أصلية', part_tier: 'original', part_used: 'شاشة أصلية', received_at: iso(27 * HR), expected_at: iso(8 * HR), tracking_token: '44444444-4444-4444-8444-444444444444', warranty_days: 14, created_at: iso(27 * HR) },
    { ...base, id: 't5', ref: 'SYP1045', no: 1045, customer_id: 'c5', device_id: 'd5', brand: 'iPhone', model: '12', imei: '353322110099887', complaint: 'السماعة واطية في المكالمات', status: 'received', public_work: 'استلمنا الجهاز وبدأنا الفحص', received_at: iso(25 * MIN), expected_at: iso(-1 * DAY), priority: 0, tracking_token: '55555555-5555-4555-8555-555555555555', warranty_days: 0, created_at: iso(25 * MIN) },
    { ...base, id: 't6', ref: 'SYP1046', no: 1046, customer_id: 'c6', device_id: 'd6', brand: 'Realme', model: 'C55', imei: '865577889900112', complaint: 'وقع في المية وبقى بيهنج', status: 'diagnosing', fault: 'water', public_work: 'فحص آثار السوائل', received_at: iso(90 * MIN), expected_at: iso(-1 * DAY), tracking_token: '66666666-6666-4666-8666-666666666666', warranty_days: 0, created_at: iso(90 * MIN) },
    { ...base, id: 't7', ref: 'SYP1047', no: 1047, customer_id: 'c1', device_id: 'd7', brand: 'Samsung', model: 'Galaxy A32', imei: '357700112233445', complaint: 'مش بيشحن خالص', status: 'testing', fault: 'charging', public_work: 'تغيير سوكيت الشحن واختبار الشحن السريع', part_tier: 'original', part_used: 'سوكيت شحن', received_at: iso(26 * HR), expected_at: iso(-4 * HR), tracking_token: '77777777-7777-4777-8777-777777777777', warranty_days: 30, created_at: iso(26 * HR) },
    { ...base, id: 't8', ref: 'SYP1048', no: 1048, customer_id: 'c2', device_id: 'd8', brand: 'iPhone', model: '11', imei: '352211009988776', complaint: 'البطارية خلصت ومش بتقعد', status: 'ready', fault: 'battery', public_work: 'تغيير البطارية والاختبار النهائي', part_tier: 'original', part_used: 'بطارية أصلية', received_at: iso(2 * DAY), expected_at: iso(2 * HR), tracking_token: '88888888-8888-4888-8888-888888888888', warranty_days: 90, created_at: iso(2 * DAY) },
    { ...base, id: 't9', ref: 'SYP1049', no: 1049, customer_id: 'c3', device_id: 'd9', brand: 'Samsung', model: 'Galaxy S21', imei: '352099001761481', complaint: 'الشاشة وقعت واتكسرت', condition_in: 'الشاشة مكسورة بالكامل', accessories: 'خط الشاحن', status: 'delivered', fault: 'screen', public_work: 'تغيير الشاشة والاختبار', work_done: 'تغيير شاشة أصلية + اختبار اللمس والكاميرا', part_tier: 'original', part_used: 'شاشة أصلية', photo_before: phBefore('Galaxy S21'), photo_after: phAfter('Galaxy S21'), show_in_gallery: true, gallery_details: 'الشاشة كانت مكسورة بالكامل، اتغيرت بشاشة أصلية والجهاز رجع شكله الجديد.', received_at: iso(8 * DAY), expected_at: iso(6 * DAY), tracking_token: '99999999-9999-4999-8999-999999999999', warranty_days: 30, warranty_start: iso(6 * DAY), warranty_ends: iso(-24 * DAY), created_at: iso(8 * DAY) },
    { ...base, id: 't10', ref: 'SYP1050', no: 1050, customer_id: 'c4', device_id: 'd10', brand: 'Huawei', model: 'Nova 9', imei: '866112233445566', complaint: 'المنفذ مكسور ومش بيثبت الكابل', status: 'delivered', fault: 'charging', public_work: 'تغيير سوكيت الشحن', work_done: 'تغيير سوكيت الشحن', part_tier: 'premium', part_used: 'سوكيت شحن', photo_before: phBefore('Nova 9'), photo_after: phAfter('Nova 9'), show_in_gallery: true, gallery_details: 'منفذ الشحن كان مكسور، اتغير واتجرب مع أكتر من شاحن.', received_at: iso(22 * DAY), expected_at: iso(20 * DAY), tracking_token: '10101010-1010-4010-8010-101010101010', warranty_days: 30, warranty_start: iso(20 * DAY), warranty_ends: iso(-10 * DAY), created_at: iso(22 * DAY) },
    { ...base, id: 't11', ref: 'SYP1051', no: 1051, customer_id: 'c5', device_id: 'd11', brand: 'Samsung', model: 'Galaxy A14', imei: '357744556677889', complaint: 'الجهاز بطيء وبهنج', status: 'delivered', fault: 'software', public_work: 'فورمات وتحديث النظام', work_done: 'فورمات وتحديث النظام', received_at: iso(41 * DAY), expected_at: iso(40 * DAY), tracking_token: '11111111-2222-4333-8444-555555555555', warranty_days: 0, created_at: iso(41 * DAY) },
    { ...base, id: 't12', ref: 'SYP1052', no: 1052, customer_id: 'c6', device_id: 'd12', brand: 'Tecno', model: 'Spark 10', imei: '869988776655443', complaint: 'الجهاز بيسخن', status: 'cancelled', public_work: 'الجهاز اتلغى', received_at: iso(27 * DAY), expected_at: iso(26 * DAY), tracking_token: '12121212-3434-4545-8656-787878787878', warranty_days: 0, created_at: iso(27 * DAY) },
    { ...base, id: 't13', ref: 'SYP1053', no: 1053, customer_id: 'c5', device_id: 'd13', brand: 'Xiaomi', model: 'Poco M5', imei: '864433221100998', complaint: 'الشاشة اتكسرت', status: 'delivered', fault: 'screen', public_work: 'تغيير الشاشة', work_done: 'تغيير شاشة كاملة', part_tier: 'premium', part_used: 'شاشة سيرفس باك', photo_before: phBefore('Poco M5'), photo_after: phAfter('Poco M5'), show_in_gallery: true, gallery_details: 'الشاشة اتغيرت بشاشة سيرفس باك والجهاز اتسلم بعد اختبار كامل.', received_at: iso(4 * DAY), expected_at: iso(3 * DAY), tracking_token: '13131313-2424-4545-8666-797979797979', warranty_days: 30, warranty_start: iso(3 * DAY), warranty_ends: iso(-27 * DAY), created_at: iso(4 * DAY) },
    { ...base, id: 't14', ref: 'SYP1054', no: 1054, customer_id: 'c3', device_id: 'd9', brand: 'Samsung', model: 'Galaxy S21', imei: '352099001761481', complaint: 'الشاشة فيها خط أخضر من تحت', status: 'received', priority: 0, fault: 'screen', public_work: 'فتحنا تذكرة ضمان جارية الفحص', is_warranty: true, parent_ticket_id: 't9', received_at: iso(90 * MIN), expected_at: iso(-1 * DAY), tracking_token: '14141414-2525-4646-8787-808080808080', warranty_days: 0, created_at: iso(90 * MIN) },
    { ...base, id: 't15', ref: 'SYP1055', no: 1055, customer_id: 'c1', device_id: 'd1', brand: 'iPhone', model: '13', imei: '356789104512378', complaint: 'البطارية خلصت', status: 'delivered', fault: 'battery', public_work: 'تغيير البطارية', work_done: 'تغيير بطارية أصلية', part_tier: 'original', part_used: 'بطارية أصلية', received_at: iso(186 * DAY), expected_at: iso(185 * DAY), tracking_token: '15151515-2626-4747-8888-919191919191', warranty_days: 30, warranty_start: iso(185 * DAY), warranty_ends: iso(155 * DAY), created_at: iso(186 * DAY) },
    { ...base, id: 't16', ref: 'SYP1056', no: 1056, customer_id: 'c6', device_id: 'd12', brand: 'Tecno', model: 'Spark 10', imei: '869988776655443', complaint: 'الشاشة مكسورة', status: 'delivered', fault: 'screen', public_work: 'تغيير الشاشة', work_done: 'تغيير شاشة', part_tier: 'premium', part_used: 'شاشة كاملة', photo_before: phBefore('Spark 10'), photo_after: phAfter('Spark 10'), show_in_gallery: true, gallery_details: 'الشاشة كانت مكسورة واتغيرت بالكامل.', received_at: iso(41 * DAY), expected_at: iso(40 * DAY), tracking_token: '16161616-2727-4848-8989-929292929292', warranty_days: 14, warranty_start: iso(40 * DAY), warranty_ends: iso(26 * DAY), created_at: iso(41 * DAY) },
  ];

  const q = (id: string, ticket_id: string, version: number, amount: number, status: string, ago: number, decided: number | null = null) =>
    ({ id, ticket_id, version, amount, status, decided_at: decided === null ? null : iso(decided), created_at: iso(ago) });
  const quotations: any[] = [
    q('q1', 't1', 1, 5200, 'approved', 1.6 * HR, 1.3 * HR),
    q('q2', 't2', 1, 450, 'pending', 2.2 * HR),
    q('q3', 't3', 1, 380, 'approved', 4.2 * HR, 4 * HR),
    q('q4', 't4', 1, 1350, 'approved', 25 * HR, 24 * HR),
    q('q5a', 't7', 1, 340, 'pending', 24 * HR, 23.5 * HR),
    q('q5', 't7', 2, 300, 'approved', 23 * HR, 22.5 * HR),
    q('q6', 't8', 1, 950, 'approved', 2 * DAY - 4 * HR, 2 * DAY - 5 * HR),
    q('q7', 't9', 1, 4800, 'approved', 8 * DAY - 4 * HR, 8 * DAY - 6 * HR),
    q('q8', 't10', 1, 350, 'approved', 22 * DAY, 21 * DAY),
    q('q9', 't11', 1, 150, 'approved', 41 * DAY, 41 * DAY - 4 * HR),
    q('q10', 't13', 1, 1250, 'approved', 4 * DAY - 2 * HR, 4 * DAY - 6 * HR),
    q('q11', 't14', 1, 0, 'approved', 1 * HR, 1 * HR),
    q('q12', 't15', 1, 1800, 'approved', 186 * DAY, 185 * DAY - 4 * HR),
    q('q13', 't16', 1, 900, 'approved', 41 * DAY, 40 * DAY + 4 * HR),
  ];

  const invRow = (id: string, ticket_id: string, revenue: number, cost: number, ago: number) => {
    const profit = r2(revenue - cost), mine = r2(profit * 0.6);
    return { id, ticket_id, revenue, direct_cost: cost, profit, technician_pct: 60, technician_share: mine, shop_share: r2(profit - mine), finalized_at: iso(ago), created_at: iso(ago) };
  };
  const invoices: any[] = [
    invRow('i1', 't9', 4800, 3300, 6 * DAY),
    invRow('i2', 't10', 350, 90, 20 * DAY),
    invRow('i3', 't11', 150, 0, 40 * DAY),
    invRow('i4', 't13', 1250, 1290, 3 * DAY),
    invRow('i5', 't15', 1800, 1150, 185 * DAY),
    invRow('i6', 't16', 900, 600, 40 * DAY),
  ];
  const pay = (id: string, ticket_id: string, amount: number, ago: number, method = 'cash') => ({ id, ticket_id, amount, method, created_at: iso(ago) });
  const payments: any[] = [
    pay('pm1', 't9', 3000, 6 * DAY), pay('pm2', 't9', 1800, 6 * DAY - 10 * MIN),
    pay('pm3', 't10', 350, 20 * DAY), pay('pm4', 't11', 150, 40 * DAY),
    pay('pm5', 't13', 1000, 3 * DAY), pay('pm6', 't15', 1800, 185 * DAY), pay('pm7', 't16', 900, 40 * DAY),
    pay('pm8', 't8', 200, 1 * DAY),
  ];

  let hid = 1;
  const hist = (ticket_id: string, rows: [string, number][]) => rows.map(([s, ago]) => ({ id: hid++, ticket_id, to_status: s, changed_at: iso(ago) }));
  const status_history: any[] = [
    ...hist('t1', [['received', 2 * HR], ['diagnosing', 1.8 * HR], ['awaiting_approval', 1.6 * HR], ['queued', 1.3 * HR], ['in_progress', 1 * HR]]),
    ...hist('t2', [['received', 3 * HR], ['diagnosing', 2.6 * HR], ['awaiting_approval', 2.2 * HR]]),
    ...hist('t3', [['received', 5 * HR], ['diagnosing', 4.6 * HR], ['awaiting_approval', 4.2 * HR], ['queued', 4 * HR]]),
    ...hist('t4', [['received', 27 * HR], ['diagnosing', 26 * HR], ['awaiting_approval', 25 * HR], ['queued', 24 * HR], ['awaiting_parts', 20 * HR]]),
    ...hist('t5', [['received', 25 * MIN]]),
    ...hist('t6', [['received', 90 * MIN], ['diagnosing', 70 * MIN]]),
    ...hist('t7', [['received', 26 * HR], ['diagnosing', 25 * HR], ['awaiting_approval', 24 * HR], ['queued', 23 * HR], ['in_progress', 20 * HR], ['testing', 3 * HR]]),
    ...hist('t8', [['received', 2 * DAY], ['diagnosing', 2 * DAY - 2 * HR], ['awaiting_approval', 2 * DAY - 4 * HR], ['queued', 2 * DAY - 5 * HR], ['in_progress', 1.5 * DAY], ['testing', 10 * HR], ['ready', 4 * HR]]),
    ...hist('t9', [['received', 8 * DAY], ['diagnosing', 8 * DAY - 2 * HR], ['awaiting_approval', 8 * DAY - 4 * HR], ['queued', 8 * DAY - 6 * HR], ['in_progress', 7.5 * DAY], ['testing', 6.5 * DAY], ['ready', 6.2 * DAY], ['delivered', 6 * DAY]]),
    ...hist('t10', [['received', 22 * DAY], ['diagnosing', 21.8 * DAY], ['awaiting_approval', 21.6 * DAY], ['queued', 21.4 * DAY], ['in_progress', 21 * DAY], ['testing', 20.4 * DAY], ['ready', 20.2 * DAY], ['delivered', 20 * DAY]]),
    ...hist('t11', [['received', 41 * DAY], ['diagnosing', 40.8 * DAY], ['awaiting_approval', 40.6 * DAY], ['queued', 40.4 * DAY], ['in_progress', 40.2 * DAY], ['testing', 40.1 * DAY], ['ready', 40.05 * DAY], ['delivered', 40 * DAY]]),
    ...hist('t12', [['received', 27 * DAY], ['cancelled', 26 * DAY]]),
    ...hist('t13', [['received', 4 * DAY], ['diagnosing', 3.8 * DAY], ['awaiting_approval', 3.6 * DAY], ['queued', 3.4 * DAY], ['in_progress', 3.2 * DAY], ['testing', 3.1 * DAY], ['ready', 3.05 * DAY], ['delivered', 3 * DAY]]),
    ...hist('t14', [['received', 90 * MIN]]),
    ...hist('t15', [['received', 186 * DAY], ['delivered', 185 * DAY]]),
    ...hist('t16', [['received', 41 * DAY], ['delivered', 40 * DAY]]),
  ];

  const parts: any[] = [
    { id: 'p1', sku: 'SCR-IP13', name: 'شاشة iPhone 13 أصلية', qty: 4, min_qty: 2, avg_cost: 4200, created_at: iso(30 * DAY) },
    { id: 'p2', sku: 'BAT-A52', name: 'بطارية Samsung A52', qty: 1, min_qty: 2, avg_cost: 280, created_at: iso(30 * DAY) },
    { id: 'p3', sku: 'SCR-A52', name: 'شاشة Samsung A52', qty: 0, min_qty: 1, avg_cost: 950, created_at: iso(30 * DAY) },
    { id: 'p4', sku: 'CHG-TYPEC', name: 'سوكيت شحن Type-C', qty: 12, min_qty: 5, avg_cost: 35, created_at: iso(30 * DAY) },
    { id: 'p5', sku: 'BCK-IP13', name: 'ضهر iPhone 13', qty: 6, min_qty: 2, avg_cost: 650, created_at: iso(30 * DAY) },
    { id: 'p6', sku: 'CAM-OA57', name: 'كاميرا خلفية Oppo A57', qty: 3, min_qty: 1, avg_cost: 210, created_at: iso(30 * DAY) },
  ];
  const mv = (id: string, part_id: string, kind: string, qty: number, unit_cost: number, ago: number, ticket_id: string | null = null) => ({ id, part_id, ticket_id, kind, qty, unit_cost, created_at: iso(ago) });
  const stock_movements: any[] = [
    mv('m1', 'p1', 'consume', -1, 4200, 1.2 * HR, 't1'),
    mv('m2', 'p1', 'consume', -1, 3300, 7 * DAY, 't9'),
    mv('m3', 'p4', 'consume', -1, 90, 21 * DAY, 't10'),
    mv('m4', 'p1', 'purchase', 5, 4200, 10 * DAY),
    mv('m5', 'p4', 'purchase', 13, 35, 12 * DAY),
    mv('m6', 'p2', 'purchase', 2, 280, 15 * DAY),
    mv('m7', 'p3', 'purchase', 1, 950, 20 * DAY),
    mv('m8', 'p5', 'purchase', 6, 650, 9 * DAY),
    mv('m9', 'p6', 'purchase', 3, 210, 11 * DAY),
  ];
  const ticket_costs: any[] = [
    { id: 'tc1', ticket_id: 't13', description: 'شاشة Poco M5 من المورد', amount: 1290, created_at: iso(4 * DAY), reverses: null },
    { id: 'tc2', ticket_id: 't1', description: 'بكرة قفل الشاشة ومواد تركيب', amount: 120, created_at: iso(1 * HR), reverses: null },
  ];

  const ticket_updates: any[] = [
    { id: 'u1', ticket_id: 't9', at_status: 'in_progress', note: 'غيّرنا الشاشة الأصلية والجهاز شغال تمام', photos: [], created_at: iso(7 * DAY) },
    { id: 'u2', ticket_id: 't9', at_status: 'testing', note: 'اختبار اللمس والكاميرا والشحن تمام', photos: [], created_at: iso(6.5 * DAY) },
    { id: 'u3', ticket_id: 't1', at_status: 'in_progress', note: 'الشاشة الأصلية وصلت وبدأنا التركيب', photos: [], created_at: iso(0.8 * HR) },
    { id: 'u4', ticket_id: 't2', at_status: 'awaiting_approval', note: 'الجهاز محتاج تغيير سوكيت الشحن، التكلفة 450 جنيه', photos: [], created_at: iso(2.2 * HR) },
    { id: 'u5', ticket_id: 't8', at_status: 'ready', note: 'الجهاز جاهز، الاختبار النهائي تمام', photos: [], created_at: iso(4 * HR) },
  ];

  const warranty_claims: any[] = [
    { id: 'wc1', ticket_id: 't9', claim_ticket_id: null, source: 'customer', note: 'الشاشة فيها خط أخضر خفيف من تحت', status: 'new', created_at: iso(1 * DAY), decided_at: null },
  ];

  const pairs = [
    ['received', 'diagnosing'], ['received', 'cancelled'],
    ['diagnosing', 'awaiting_approval'], ['diagnosing', 'cancelled'],
    ['awaiting_approval', 'queued'], ['awaiting_approval', 'cancelled'],
    ['queued', 'in_progress'], ['queued', 'awaiting_parts'], ['queued', 'cancelled'],
    ['awaiting_parts', 'queued'], ['awaiting_parts', 'in_progress'], ['awaiting_parts', 'cancelled'],
    ['in_progress', 'testing'], ['in_progress', 'awaiting_parts'],
    ['testing', 'ready'], ['testing', 'in_progress'],
    ['ready', 'delivered'],
  ];
  const status_transitions = pairs.map(([f, t]) => ({ f, t }));

  const shop_settings: any[] = [{
    id: true, contact_name: 'محمد', whatsapp: '01012857997',
    address: 'شارع 9، المعادي، القاهرة', map_url: 'https://maps.google.com/?q=Maadi+Cairo', photo_url: null, desk_url: null,
    open_hour: 12, close_hour: 22, present_on: cairoDay(0),
    warranty_days: 30, warranty_soon_days: 7, warranty_cover: 'نفس العطل ونفس القطعة',
    reward_kind: 'discount', reward_value: 50, point_value: 1,
  }];

  const price_table: any[] = [
    { id: 'pr1', brand: 'Samsung', model: 'A52', fault: 'screen', tier: 'original', price_min: 1800, price_max: 2300, model_key: 'samsung a52', updated_at: iso(5 * DAY) },
    { id: 'pr2', brand: 'Samsung', model: 'A52', fault: 'screen', tier: 'premium', price_min: 1200, price_max: 1600, model_key: 'samsung a52', updated_at: iso(5 * DAY) },
    { id: 'pr3', brand: 'Samsung', model: 'A52', fault: 'charging', tier: 'original', price_min: 220, price_max: 350, model_key: 'samsung a52', updated_at: iso(5 * DAY) },
    { id: 'pr4', brand: 'iPhone', model: '13', fault: 'screen', tier: 'original', price_min: 4500, price_max: 5800, model_key: 'iphone 13', updated_at: iso(5 * DAY) },
    { id: 'pr5', brand: 'iPhone', model: '13', fault: 'battery', tier: 'original', price_min: 1200, price_max: 1500, model_key: 'iphone 13', updated_at: iso(5 * DAY) },
    { id: 'pr6', brand: 'Oppo', model: 'A57', fault: 'battery', tier: 'premium', price_min: 300, price_max: 420, model_key: 'oppo a57', updated_at: iso(5 * DAY) },
  ];
  const estimate_stats: any[] = [
    { day: cairoDay(-1), model_key: 'samsung a52', brand: 'Samsung', model: 'A52', fault: 'screen', found: true, hits: 7, wa: 3 },
    { day: cairoDay(-2), model_key: 'iphone 13', brand: 'iPhone', model: '13', fault: 'screen', found: true, hits: 5, wa: 2 },
    { day: cairoDay(-3), model_key: 'samsung a73', brand: 'Samsung', model: 'A73', fault: 'screen', found: false, hits: 9, wa: 4 },
    { day: cairoDay(-4), model_key: 'iphone 14', brand: 'iPhone', model: '14', fault: 'battery', found: false, hits: 6, wa: 1 },
    { day: cairoDay(-5), model_key: 'oppo a98', brand: 'Oppo', model: 'A98', fault: 'screen', found: false, hits: 4, wa: 0 },
    { day: cairoDay(-5), model_key: 'iphone 13', brand: 'iPhone', model: '13', fault: 'battery', found: true, hits: 4, wa: 2 },
    { day: cairoDay(-6), model_key: 'samsung a52', brand: 'Samsung', model: 'A52', fault: 'charging', found: true, hits: 3, wa: 1 },
    { day: cairoDay(-8), model_key: 'oppo a57', brand: 'Oppo', model: 'A57', fault: 'battery', found: true, hits: 2, wa: 1 },
  ];

  const reviews: any[] = [
    { id: 4, name: 'يوسف طارق', stars: 5, body: 'أول مرة أحس إن حد بيشرحلي العطل بصراحة. شكرًا يا هندسة.', approved: false, created_at: iso(1 * DAY) },
    { id: 3, name: 'كريم حسن', stars: 4, body: 'خدمة محترمة ومتابعة ممتازة خطوة بخطوة.', approved: true, created_at: iso(3 * DAY) },
    { id: 2, name: 'منى عبد الرحمن', stars: 5, body: 'اتصلحوا لي مشكلة الشحن في نفس اليوم.', approved: true, created_at: iso(9 * DAY) },
    { id: 1, name: 'أحمد محمود', stars: 5, body: 'شغل نضيف وسعر واضح، الشاشة أصلية والجهاز زي الجديد.', approved: true, created_at: iso(12 * DAY) },
  ];
  const bookings: any[] = [
    { id: 5, name: 'عمرو عادل', phone: '01099998888', device: 'Samsung A32', issue: 'شاشة', day: cairoDay(-2), slot: '14:00', status: 'done', created_at: iso(4 * DAY) },
    { id: 4, name: 'ناهد سمير', phone: '01555556666', device: 'iPhone 11', issue: 'بطارية', day: cairoDay(1), slot: '15:00', status: 'confirmed', created_at: iso(5 * HR) },
    { id: 3, name: 'طارق علي', phone: '01233334444', device: 'Oppo A57', issue: 'الشاشة مكسورة', day: cairoDay(1), slot: '13:00', status: 'new', created_at: iso(2 * HR) },
    { id: 2, name: 'أميرة فؤاد', phone: '01122223333', device: 'Xiaomi Redmi Note 11', issue: 'مش بيشحن', day: cairoDay(0), slot: '18:00', status: 'new', created_at: iso(40 * MIN) },
    { id: 1, name: 'محمود سيد', phone: '01011112222', device: 'Samsung A52', issue: 'الشاشة مكسورة', day: cairoDay(0), slot: '16:00', status: 'confirmed', created_at: iso(1 * DAY) },
  ];

  const reminder_rules: any[] = [
    { fault: 'battery', days: 180, enabled: true },
    { fault: 'water', days: 30, enabled: true },
    { fault: 'screen', days: 7, enabled: true },
  ];
  const warranty_defaults: any[] = [
    { fault: 'screen', days: 14 },
    { fault: 'battery', days: 90 },
    { fault: 'water', days: 7 },
  ];
  const reminders: any[] = [
    { id: 'rem1', ticket_id: 't15', customer_id: 'c1', fault: 'battery', due_on: cairoDay(-5), status: 'pending', snoozes: 0, handled_at: null, created_at: iso(185 * DAY) },
    { id: 'rem2', ticket_id: 't9', customer_id: 'c3', fault: 'screen', due_on: cairoDay(1), status: 'pending', snoozes: 0, handled_at: null, created_at: iso(6 * DAY) },
    { id: 'rem3', ticket_id: 't16', customer_id: 'c6', fault: 'screen', due_on: cairoDay(-33), status: 'done', snoozes: 0, handled_at: iso(32 * DAY), created_at: iso(40 * DAY) },
  ];

  const reward_ledger: any[] = [
    { id: 'rl1', customer_id: 'c1', kind: 'earn', egp: 50, from_customer_id: 'c5', role: 'referrer', ticket_id: 't13', note: 'مكافأة إحالة', created_at: iso(3 * DAY) },
    { id: 'rl2', customer_id: 'c5', kind: 'earn', egp: 50, from_customer_id: 'c5', role: 'referred', ticket_id: 't13', note: 'مكافأة إحالة', created_at: iso(3 * DAY) },
  ];

  const settlements: any[] = [{ id: 'st1', technician_id: 'u-demo', amount: 1000, idempotency_key: 'seed-1', created_at: iso(10 * DAY) }];

  return {
    customers, devices, repair_tickets: tickets, quotations, invoices, payments, status_history, parts, stock_movements,
    ticket_costs, ticket_updates, warranty_claims, status_transitions, shop_settings,
    profit_sharing_rules: [{ id: 1, technician_pct: 60, created_at: iso(200 * DAY) }],
    price_table, estimate_stats, reviews, bookings, reminder_rules, warranty_defaults, reminders, reward_ledger, settlements,
    push_subs: [], products: [],
  };
}

/* ------------------------------------------------------------------ engine */
type Op = 'select' | 'insert' | 'update' | 'upsert' | 'delete';
type Data = ReturnType<typeof seed>;

// relation: [target table, cardinality, local key, remote key]
const REL: Record<string, Record<string, [string, 'one' | 'many', string, string]>> = {
  customers: { repair_tickets: ['repair_tickets', 'many', 'customer_id', 'id'] },
  repair_tickets: {
    customers: ['customers', 'one', 'customer_id', 'id'],
    quotations: ['quotations', 'many', 'ticket_id', 'id'],
    invoices: ['invoices', 'many', 'ticket_id', 'id'],
    payments: ['payments', 'many', 'ticket_id', 'id'],
    status_history: ['status_history', 'many', 'ticket_id', 'id'],
  },
  quotations: { repair_tickets: ['repair_tickets', 'one', 'ticket_id', 'id'] },
  invoices: { repair_tickets: ['repair_tickets', 'one', 'ticket_id', 'id'] },
  stock_movements: { parts: ['parts', 'one', 'part_id', 'id'] },
  reminders: { customers: ['customers', 'one', 'customer_id', 'id'], repair_tickets: ['repair_tickets', 'one', 'ticket_id', 'id'] },
};

function splitTop(s: string): string[] {
  const out: string[] = []; let depth = 0, cur = '';
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const cmp = (a: any, b: any) => a == null && b == null ? 0 : a == null ? -1 : b == null ? 1 : a < b ? -1 : a > b ? 1 : 0;

export function makePreview() {
  let data: Data = seed();
  let seq = 1000;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach(f => f());
  const newId = (t: string) => `${t.slice(0, 3)}-${++seq}`;
  const rand = () => Array.from({ length: 24 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');

  function project(table: string, row: any, cols: string): any {
    if (!row) return row;
    const items = splitTop(cols || '*');
    const out: any = items.includes('*') ? { ...row } : {};
    for (const it of items) {
      if (it === '*') continue;
      const m = it.match(/^([A-Za-z_][\w]*)(?:\((.*)\))?$/s);
      if (!m) continue;
      const [, name, inner] = m;
      if (inner !== undefined) {
        const rel = REL[table]?.[name];
        if (!rel) continue;
        const [target, card, local, remote] = rel;
        const rows = (data as any)[target] || [];
        if (card === 'one') {
          const hit = rows.find((x: any) => x[remote] === row[local]);
          out[name] = hit ? project(target, hit, inner || '*') : null;
        } else {
          out[name] = rows.filter((x: any) => x[local] === row[remote]).map((x: any) => project(target, x, inner || '*'));
        }
      } else if (name in row) out[name] = row[name];
    }
    return out;
  }

  function matches(row: any, filters: [string, string, any][]) {
    return filters.every(([op, c, v]) => {
      const x = row[c];
      if (op === 'eq') return x === v;
      if (op === 'neq') return x !== v;
      if (op === 'in') return Array.isArray(v) && v.includes(x);
      if (op === 'gte') return x != null && x >= v;
      if (op === 'lte') return x != null && x <= v;
      if (op === 'gt') return x != null && x > v;
      if (op === 'lt') return x != null && x < v;
      return true;
    });
  }

  class Query {
    table: string; op: Op = 'select'; cols = '*'; wantSelect = false;
    filters: [string, string, any][] = []; orders: [string, boolean][] = [];
    lim: number | null = null; rng: [number, number] | null = null; one: '' | 'one' | 'maybe' = '';
    payload: any = null; conflict: string | null = null;
    constructor(table: string) { this.table = table; }
    select(cols = '*') { this.cols = cols; this.wantSelect = true; return this; }
    insert(p: any) { this.op = 'insert'; this.payload = p; return this; }
    update(p: any) { this.op = 'update'; this.payload = p; return this; }
    upsert(p: any, o?: any) { this.op = 'upsert'; this.payload = p; this.conflict = o?.onConflict ?? 'id'; return this; }
    delete() { this.op = 'delete'; return this; }
    eq(c: string, v: any) { this.filters.push(['eq', c, v]); return this; }
    neq(c: string, v: any) { this.filters.push(['neq', c, v]); return this; }
    gte(c: string, v: any) { this.filters.push(['gte', c, v]); return this; }
    lte(c: string, v: any) { this.filters.push(['lte', c, v]); return this; }
    gt(c: string, v: any) { this.filters.push(['gt', c, v]); return this; }
    lt(c: string, v: any) { this.filters.push(['lt', c, v]); return this; }
    in(c: string, v: any[]) { this.filters.push(['in', c, v]); return this; }
    order(c: string, o?: { ascending?: boolean }) { this.orders.push([c, o?.ascending !== false]); return this; }
    limit(n: number) { this.lim = n; return this; }
    range(a: number, b: number) { this.rng = [a, b]; return this; }
    single() { this.one = 'one'; return this; }
    maybeSingle() { this.one = 'maybe'; return this; }
    then(res?: any, rej?: any) { return this.run().then(res, rej); }

    private async run(): Promise<{ data: any; error: any }> {
      const rows: any[] = ((data as any)[this.table] ||= []);
      try {
        if (this.op === 'select') {
          let list = rows.filter(r => matches(r, this.filters));
          if (this.orders.length) {
            list = [...list].sort((a, b) => {
              for (const [c, asc] of this.orders) {
                const d = cmp(a[c], b[c]);
                if (d) return asc ? d : -d;
              }
              return 0;
            });
          }
          if (this.rng) list = list.slice(this.rng[0], this.rng[1] + 1);
          if (this.lim != null) list = list.slice(0, this.lim);
          let out: any[] = list.map(r => project(this.table, r, this.cols));
          if (this.one) {
            if (!out.length) {
              if (this.one === 'maybe') return { data: null, error: null };
              return { data: null, error: { message: 'JSON object requested, multiple (or no) rows returned', code: 'PGRST116' } };
            }
            return { data: out[0], error: null };
          }
          return { data: out, error: null };
        }

        if (this.op === 'insert') {
          const items: any[] = Array.isArray(this.payload) ? this.payload : [this.payload];
          const added: any[] = [];
          for (const it of items) {
            const row: any = { id: newId(this.table), created_at: iso(0), ...clone(it) };
            if (row.id == null) row.id = newId(this.table);
            rows.push(row); added.push(row);
          }
          emit();
          const out = added.map(r => project(this.table, r, this.cols || '*'));
          if (this.one) return { data: out[0], error: null };
          return { data: this.wantSelect ? out : null, error: null };
        }

        if (this.op === 'update') {
          const hit = rows.filter(r => matches(r, this.filters));
          hit.forEach(r => Object.assign(r, clone(this.payload)));
          emit();
          const out = hit.map(r => project(this.table, r, this.cols || '*'));
          if (this.one) return { data: out[0] ?? null, error: null };
          return { data: this.wantSelect ? out : null, error: null };
        }

        if (this.op === 'upsert') {
          const items: any[] = Array.isArray(this.payload) ? this.payload : [this.payload];
          const keys = (this.conflict || 'id').split(',').map(s => s.trim());
          const out: any[] = [];
          for (const it of items) {
            const ex = rows.find(r => keys.every(k => r[k] === it[k]));
            if (ex) { Object.assign(ex, clone(it)); out.push(project(this.table, ex, this.cols || '*')); }
            else { const row: any = { id: newId(this.table), created_at: iso(0), ...clone(it) }; rows.push(row); out.push(project(this.table, row, this.cols || '*')); }
          }
          emit();
          if (this.one) return { data: out[0], error: null };
          return { data: this.wantSelect ? out : null, error: null };
        }

        // delete
        const keep = rows.filter(r => !matches(r, this.filters));
        (data as any)[this.table] = keep;
        emit();
        return { data: null, error: null };
      } catch (e: any) {
        return { data: null, error: { message: e?.message || String(e) } };
      }
    }
  }

  /* ------------------------------------------------------------------ helpers */
  const tickets = () => data.repair_tickets;
  const ticketById = (id: string) => tickets().find(t => t.id === id);
  const latestQuote = (ticket_id: string) => data.quotations.filter(q => q.ticket_id === ticket_id).sort((a, b) => b.version - a.version)[0];
  const findTicket = (p_ref: any, p_token: any) => tickets().find(t => t.ref === p_ref && t.tracking_token === p_token);
  const cust = (id: string) => data.customers.find(c => c.id === id);
  const shop = () => data.shop_settings[0];
  const warrantyState = (t: any, soon = shop()?.warranty_soon_days ?? 7) => {
    if (!t || !t.warranty_days || !t.warranty_ends) return 'none';
    if (t.warranty_void) return 'void';
    const left = (Date.parse(t.warranty_ends) - Date.now()) / DAY;
    if (left < 0) return 'expired';
    return left <= soon ? 'soon' : 'active';
  };
  const ticketCost = (id: string) => {
    let sum = 0;
    for (const m of data.stock_movements) if (m.ticket_id === id) sum += -Number(m.qty) * Number(m.unit_cost);
    const undone = new Set(data.ticket_costs.filter(c => c.reverses).map(c => c.reverses));
    for (const c of data.ticket_costs) if (c.ticket_id === id && !c.reverses && !undone.has(c.id)) sum += Number(c.amount);
    return r2(sum);
  };
  const logTicket = (ticket_id: string, to_status: string) => {
    const id = Math.max(0, ...data.status_history.map(h => Number(h.id) || 0)) + 1;
    data.status_history.push({ id, ticket_id, to_status, changed_at: iso(0) });
  };
  const deliver = (t: any) => {
    if (!t.warranty_days) {
      const def = data.warranty_defaults.find(d => d.fault === t.fault)?.days;
      t.warranty_days = def ?? shop()?.warranty_days ?? 0;
    }
    if (t.warranty_days > 0 && !t.warranty_start) {
      t.warranty_start = iso(0);
      t.warranty_ends = new Date(Date.now() + t.warranty_days * DAY).toISOString();
    }
    const rule = data.reminder_rules.find(r => r.fault === t.fault && r.enabled);
    if (rule && t.fault && !data.reminders.some(r => r.ticket_id === t.id)) {
      data.reminders.push({ id: 'rem-' + t.id, ticket_id: t.id, customer_id: t.customer_id, fault: t.fault, due_on: cairoDay(rule.days), status: 'pending', snoozes: 0, handled_at: null, created_at: iso(0) });
    }
  };
  const priceRow = (p_brand: string, p_model: string) => data.price_table.filter(r => r.brand.toLowerCase() === String(p_brand).trim().toLowerCase() && r.model.toLowerCase() === String(p_model).trim().toLowerCase());

  /* --------------------------------------------------------------------- rpcs */
  const handlers: Record<string, (a: any) => any> = {
    public_queue() {
      const open = tickets().filter(t => !['delivered', 'cancelled'].includes(t.status));
      const waiting = open.filter(t => t.status !== 'ready')
        .sort((a, b) => a.priority - b.priority || Date.parse(a.received_at) - Date.parse(b.received_at));
      const ready = open.filter(t => t.status === 'ready').sort((a, b) => Date.parse(a.received_at) - Date.parse(b.received_at));
      return [...waiting.map((t, i) => ({ t, turn: i + 1 })), ...ready.map(t => ({ t, turn: null }))].map(({ t, turn }) => ({
        ref: t.ref, device: `${t.brand} ${t.model}`, work: t.public_work, status: t.status,
        received_at: t.received_at, price: latestQuote(t.id)?.amount ?? null, turn, fault: t.fault,
      }));
    },
    public_gallery() {
      return tickets().filter(t => t.show_in_gallery && t.photo_before && t.photo_after && ['ready', 'delivered'].includes(t.status))
        .map(t => {
          const done = t.status === 'delivered' ? data.status_history.filter(h => h.ticket_id === t.id && h.to_status === 'delivered').pop()?.changed_at : null;
          return { id: t.id, device: `${t.brand} ${t.model}`, before_url: t.photo_before, after_url: t.photo_after, work: t.work_done, done_at: done || t.received_at, details: t.gallery_details };
        })
        .sort((a, b) => Date.parse(b.done_at) - Date.parse(a.done_at));
    },
    booking_board() {
      const s = shop();
      return {
        open: s.open_hour, close: s.close_hour, present: s.present_on === cairoDay(0),
        working: tickets().filter(t => ['in_progress', 'testing'].includes(t.status)).length,
        taken: data.bookings.filter(b => b.status !== 'cancelled' && b.day >= cairoDay(0)).map(b => `${b.day} ${b.slot}`),
      };
    },
    set_presence(a) { shop().present_on = a.p_here ? cairoDay(0) : null; return null; },
    book_visit(a) {
      if (!a.p_day || a.p_day < cairoDay(0) || a.p_day > cairoDay(13)) throw new Error('bad_day');
      if (!a.p_slot || !/^[0-9]{2}:00$/.test(a.p_slot)) throw new Error('bad_slot');
      const h = parseInt(String(a.p_slot).slice(0, 2), 10), s = shop();
      if (h < s.open_hour || h >= s.close_hour) throw new Error('bad_slot');
      if (data.bookings.some(b => b.day === a.p_day && b.slot === a.p_slot && b.status !== 'cancelled')) throw new Error('taken');
      data.bookings.push({ id: Math.max(0, ...data.bookings.map(b => Number(b.id) || 0)) + 1, name: a.p_name, phone: a.p_phone, device: a.p_device, issue: a.p_issue || '', day: a.p_day, slot: a.p_slot, status: 'new', created_at: iso(0) });
      return null;
    },
    public_passport(a) {
      const d = data.devices.find(x => x.passport_token === a.p_token && x.passport_public);
      if (!d) return { ok: false, device: null, since: null, repairs: [] };
      const reps = tickets().filter(t => t.device_id === d.id && t.status === 'delivered').map(t => {
        const done = data.status_history.filter(h => h.ticket_id === t.id && h.to_status === 'delivered').pop()?.changed_at || t.received_at;
        return {
          done_at: done, fault: t.fault, work: t.work_done, part: t.part_used, tier: t.part_tier, followup: t.is_warranty,
          before: t.show_in_gallery ? t.photo_before : null, after: t.show_in_gallery ? t.photo_after : null,
          warranty: { state: warrantyState(t), days: t.warranty_days, ends_at: t.warranty_ends },
        };
      }).sort((x, y) => Date.parse(y.done_at) - Date.parse(x.done_at));
      const since = reps.length ? reps[reps.length - 1].done_at : null;
      return { ok: true, device: { brand: d.brand, model: d.model, imei_last4: String(d.imei || '').slice(-4) }, since, repairs: reps };
    },
    track_repair(a) {
      const t = findTicket(a.p_ref, a.p_token);
      if (!t) return null;
      const qq = latestQuote(t.id);
      return {
        ref: t.ref, no: t.no, device: `${t.brand} ${t.model}`, status: t.status, received_at: t.received_at, expected_at: t.expected_at, fault: t.fault,
        quotation: qq ? { id: qq.id, amount: qq.amount, status: qq.status } : null,
        paid: r2(data.payments.filter(p => p.ticket_id === t.id).reduce((s, p) => s + Number(p.amount), 0)),
        timeline: data.status_history.filter(h => h.ticket_id === t.id).sort((x, y) => x.id - y.id).map(h => ({ status: h.to_status, at: h.changed_at })),
      };
    },
    track_updates(a) {
      const t = findTicket(a.p_ref, a.p_token);
      if (!t) return { ok: false, updates: [] };
      return {
        ok: true,
        updates: data.ticket_updates.filter(u => u.ticket_id === t.id).sort((x, y) => Date.parse(y.created_at) - Date.parse(x.created_at))
          .map(u => ({ id: u.id, status: u.at_status, note: u.note, photos: u.photos || [], at: u.created_at })),
      };
    },
    track_warranty(a) {
      const t = findTicket(a.p_ref, a.p_token), s = shop();
      if (!t) return { ok: false, state: 'unavailable' };
      const b = t.is_warranty && t.parent_ticket_id ? ticketById(t.parent_ticket_id) || t : t;
      const claim = data.warranty_claims.filter(c => c.ticket_id === b.id).sort((x, y) => Date.parse(y.created_at) - Date.parse(x.created_at))[0];
      if (b.status !== 'delivered' && !t.is_warranty) {
        const days = b.warranty_days || data.warranty_defaults.find(d => d.fault === b.fault)?.days || s.warranty_days || 0;
        return { ok: true, state: days > 0 && b.status !== 'cancelled' ? 'pending' : 'none', days, ends_at: null, soon_days: s.warranty_soon_days, cover: s.warranty_cover, followup: false, claim: null };
      }
      return { ok: true, state: warrantyState(b), days: b.warranty_days, ends_at: b.warranty_ends, soon_days: s.warranty_soon_days, cover: s.warranty_cover, followup: t.is_warranty, claim: claim?.status ?? null };
    },
    track_passport(a) {
      const t = findTicket(a.p_ref, a.p_token);
      const d = t?.device_id ? data.devices.find(x => x.id === t.device_id && x.customer_id === t.customer_id) : null;
      if (!d) return { ok: false, public: null, token: null, repairs: 0 };
      return { ok: true, public: d.passport_public, token: d.passport_token, repairs: tickets().filter(r => r.device_id === d.id && r.status === 'delivered').length };
    },
    set_passport_public(a) {
      const t = findTicket(a.p_ref, a.p_token);
      const d = t?.device_id ? data.devices.find(x => x.id === t.device_id && x.customer_id === t.customer_id) : null;
      if (d) {
        if (a.p_on !== null && a.p_on !== undefined) d.passport_public = !!a.p_on;
        if (a.p_rotate) d.passport_token = rand();
      }
      return handlers.track_passport(a);
    },
    set_device_passport(a) {
      const d = data.devices.find(x => x.id === a.p_device);
      if (!d) throw new Error('device_not_found');
      if (a.p_on !== null && a.p_on !== undefined) d.passport_public = !!a.p_on;
      return null;
    },
    track_reward(a) {
      const t = findTicket(a.p_ref, a.p_token), s = shop();
      if (!t) return { ok: false, code: null, balance: 0, kind: null, value: 0, point_value: 1, redeemed_here: 0, waiting: false };
      const c = cust(t.customer_id);
      return {
        ok: true, code: c?.referral_code ?? null,
        balance: r2(data.reward_ledger.filter(r => r.customer_id === c?.id).reduce((s2, r) => s2 + Number(r.egp), 0)),
        kind: s.reward_kind, value: s.reward_value, point_value: s.point_value,
        redeemed_here: r2(data.reward_ledger.filter(r => r.ticket_id === t.id && r.kind === 'redeem').reduce((s2, r) => s2 - Number(r.egp), 0)),
        waiting: !!c?.referred_by && !data.reward_ledger.some(r => r.from_customer_id === c.id && r.customer_id === c.id && r.kind === 'earn'),
      };
    },
    reward_balance(a) { return r2(data.reward_ledger.filter(r => r.customer_id === a.p_customer).reduce((s, r) => s + Number(r.egp), 0)); },
    redeem_reward(a) {
      if (!(Number(a.p_amount) > 0)) throw new Error('bad_amount');
      if (data.reward_ledger.some(r => r.idempotency_key === a.p_key)) return null;
      const t = ticketById(a.p_ticket), c = t && cust(t.customer_id), qq = t && latestQuote(t.id);
      if (!t || !c || !qq) throw new Error('ticket_closed');
      const bal = data.reward_ledger.filter(r => r.customer_id === c.id).reduce((s, r) => s + Number(r.egp), 0);
      if (a.p_amount > bal + 0.001) throw new Error('insufficient_reward');
      if (a.p_amount > Number(qq.amount) + 0.001) throw new Error('discount_exceeds_price');
      const paid = data.payments.filter(p => p.ticket_id === t.id).reduce((s, p) => s + Number(p.amount), 0);
      if (Number(qq.amount) - a.p_amount < paid - 0.001) throw new Error('discount_below_paid');
      data.quotations.push({ id: newId('q'), ticket_id: t.id, version: qq.version + 1, amount: r2(Number(qq.amount) - a.p_amount), status: 'approved', decided_at: iso(0), created_at: iso(0) });
      data.reward_ledger.push({ id: newId('rl'), customer_id: c.id, kind: 'redeem', egp: -r2(a.p_amount), ticket_id: t.id, note: 'خصم مكافآت', idempotency_key: a.p_key, created_at: iso(0) });
      return null;
    },
    link_referral(a) {
      const c = data.customers.find(x => x.id === a.p_customer);
      const ref = data.customers.find(x => x.referral_code === String(a.p_code || '').trim().toUpperCase());
      if (!ref) throw new Error('bad_code');
      if (ref.id === c?.id) throw new Error('self_referral');
      if (c?.referred_by) throw new Error('already_referred');
      if (tickets().some(t => t.customer_id === c?.id && t.status === 'delivered')) throw new Error('not_new_customer');
      if (c) { c.referred_by = ref.id; c.referral_linked_at = iso(0); }
      return null;
    },
    change_status(a) {
      const t = ticketById(a.p_ticket);
      if (!t) throw new Error('ticket_not_found');
      if (!data.status_transitions.some(x => x.f === t.status && x.t === a.p_to)) throw new Error('invalid_transition');
      if (a.p_to === 'delivered') {
        if (!data.invoices.some(i => i.ticket_id === t.id)) throw new Error('invoice_required');
        const qq = latestQuote(t.id);
        if (!qq) throw new Error('quotation_not_approved');
        if (qq.status !== 'approved') throw new Error('quotation_not_approved');
      }
      t.status = a.p_to;
      logTicket(t.id, a.p_to);
      if (a.p_to === 'delivered') deliver(t);
      return null;
    },
    record_payment(a) {
      const t = ticketById(a.p_ticket);
      if (!t) throw new Error('ticket_not_found');
      if (data.payments.some(p => p.idempotency_key && p.idempotency_key === a.p_key)) return null;
      const inv = data.invoices.find(i => i.ticket_id === t.id);
      const paid = data.payments.filter(p => p.ticket_id === t.id).reduce((s, p) => s + Number(p.amount), 0);
      if (Number(a.p_amount) > 0 && inv && paid + Number(a.p_amount) > Number(inv.revenue) + 0.001) throw new Error('overpayment');
      data.payments.push({ id: newId('pm'), ticket_id: t.id, amount: r2(Number(a.p_amount)), method: a.p_method || 'cash', idempotency_key: a.p_key, created_at: iso(0) });
      return null;
    },
    finalize_invoice(a) {
      const t = ticketById(a.p_ticket);
      if (!t) throw new Error('ticket_not_found');
      if (data.invoices.some(i => i.ticket_id === t.id)) return null;
      const qq = latestQuote(t.id);
      if (!qq || qq.status !== 'approved') throw new Error('quotation_not_approved');
      const revenue = r2(Number(qq.amount)), cost = ticketCost(t.id), profit = r2(revenue - cost);
      const pct = Number(t.technician_pct || data.profit_sharing_rules[0]?.technician_pct || 60), mine = r2((profit * pct) / 100);
      data.invoices.push({ id: newId('i'), ticket_id: t.id, revenue, direct_cost: cost, profit, technician_pct: pct, technician_share: mine, shop_share: r2(profit - mine), finalized_at: iso(0), created_at: iso(0) });
      return null;
    },
    decide_quote(a) {
      const qq = data.quotations.find(q => q.id === a.p_quote);
      if (!qq) throw new Error('quotation_not_found');
      if (a.p_token) {
        const t = ticketById(qq.ticket_id);
        if (!t || t.tracking_token !== a.p_token) throw new Error('quotation_not_found');
      }
      qq.status = a.p_approve ? 'approved' : 'rejected';
      qq.decided_at = iso(0);
      return null;
    },
    add_ticket_cost(a) {
      if (data.ticket_costs.some(c => c.idempotency_key && c.idempotency_key === a.p_key)) return null;
      data.ticket_costs.push({ id: newId('tc'), ticket_id: a.p_ticket, description: a.p_description || 'تكلفة', amount: r2(Number(a.p_amount)), idempotency_key: a.p_key, reverses: null, created_at: iso(0) });
      return null;
    },
    remove_ticket_cost(a) {
      const c = data.ticket_costs.find(x => x.id === a.p_id);
      if (c) data.ticket_costs.push({ id: newId('tc'), ticket_id: c.ticket_id, description: 'عكس: ' + c.description, amount: -Number(c.amount), reverses: c.id, created_at: iso(0) });
      return null;
    },
    move_stock(a) {
      const part = data.parts.find(p => p.id === a.p_part);
      if (!part) throw new Error('part_not_found');
      const qty = Number(a.p_qty);
      if (a.p_kind === 'purchase') {
        const oldQty = Number(part.qty) || 0, cost = Number(a.p_unit_cost) || 0;
        part.avg_cost = oldQty + qty > 0 ? r2((oldQty * Number(part.avg_cost) + qty * cost) / (oldQty + qty)) : cost;
        part.qty = oldQty + qty;
        data.stock_movements.push({ id: newId('m'), part_id: part.id, ticket_id: null, kind: 'purchase', qty, unit_cost: cost, idempotency_key: a.p_key, created_at: iso(0) });
      } else {
        if (Number(part.qty) < qty) throw new Error('insufficient_stock');
        part.qty = Number(part.qty) - qty;
        data.stock_movements.push({ id: newId('m'), part_id: part.id, ticket_id: a.p_ticket || null, kind: 'consume', qty: -qty, unit_cost: Number(part.avg_cost), idempotency_key: a.p_key, created_at: iso(0) });
      }
      return null;
    },
    set_price(a) {
      const key = `${String(a.p_brand).trim()} ${String(a.p_model).trim()}`.toLowerCase();
      const ex = data.price_table.find(r => r.model_key === key && r.fault === a.p_fault && r.tier === a.p_tier);
      const row = { brand: String(a.p_brand).trim(), model: String(a.p_model).trim(), fault: a.p_fault, tier: a.p_tier, price_min: Number(a.p_min), price_max: Number(a.p_max), model_key: key, updated_at: iso(0) };
      if (ex) Object.assign(ex, row); else data.price_table.push({ id: newId('pr'), ...row });
      return null;
    },
    remove_price(a) { data.price_table = data.price_table.filter(r => r.id !== a.p_id); return null; },
    price_models(a) {
      const b = String(a.p_brand || '').trim().toLowerCase();
      const names = Array.from(new Set(data.price_table.filter(r => r.brand.toLowerCase() === b).map(r => r.model)));
      return names.map(model => ({ model }));
    },
    price_estimate(a) {
      const rows = priceRow(a.p_brand, a.p_model).filter(r => r.fault === a.p_fault);
      const key = `${String(a.p_brand).trim()} ${String(a.p_model).trim()}`.toLowerCase();
      const found = rows.length > 0, today = cairoDay(0);
      const st = data.estimate_stats.find(s => s.day === today && s.model_key === key && s.fault === a.p_fault);
      if (st) { st.hits += 1; st.found = found || st.found; }
      else data.estimate_stats.push({ day: today, model_key: key, brand: String(a.p_brand).trim(), model: String(a.p_model).trim(), fault: a.p_fault, found, hits: 1, wa: 0 });
      return { ok: true, found, tiers: rows.map(r => ({ tier: r.tier, min: Number(r.price_min), max: Number(r.price_max) })) };
    },
    estimate_wa(a) {
      const key = `${String(a.p_brand).trim()} ${String(a.p_model).trim()}`.toLowerCase(), today = cairoDay(0);
      const st = data.estimate_stats.find(s => s.day === today && s.model_key === key && s.fault === a.p_fault);
      if (st) st.wa += 1;
      return null;
    },
    mark_reminder(a) {
      const r = data.reminders.find(x => x.id === a.p_id);
      if (!r || r.status !== 'pending') throw new Error('reminder_closed');
      if (a.p_action === 'done') { r.status = 'done'; r.handled_at = iso(0); }
      else if (a.p_action === 'skip') r.status = 'skipped';
      else if (a.p_action === 'later') { r.due_on = new Date(Date.parse(r.due_on + 'T12:00:00Z') + Number(a.p_days || 3) * DAY).toISOString().slice(0, 10); r.snoozes = (r.snoozes || 0) + 1; }
      return null;
    },
    set_profit_split(a) {
      const pct = r2(100 - Number(a.p_shop_pct));
      data.profit_sharing_rules.unshift({ id: (data.profit_sharing_rules[0]?.id || 0) + 1, technician_pct: pct, created_at: iso(0) });
      if (a.p_apply_open) tickets().forEach(t => { if (!['delivered', 'cancelled'].includes(t.status) && !data.invoices.some(i => i.ticket_id === t.id)) t.technician_pct = pct; });
      return null;
    },
    set_reminder_rule(a) {
      const r = data.reminder_rules.find(x => x.fault === a.p_fault);
      if (r) Object.assign(r, { days: Number(a.p_days), enabled: a.p_enabled !== false });
      else data.reminder_rules.push({ fault: a.p_fault, days: Number(a.p_days), enabled: a.p_enabled !== false });
      return null;
    },
    set_warranty_default(a) {
      const r = data.warranty_defaults.find(x => x.fault === a.p_fault);
      if (r) r.days = Number(a.p_days); else data.warranty_defaults.push({ fault: a.p_fault, days: Number(a.p_days) });
      return null;
    },
    set_warranty_days(a) {
      const t = ticketById(a.p_ticket);
      if (!t) throw new Error('ticket_not_found');
      const days = Number(a.p_days);
      if (!(days >= 0 && days <= 3650)) throw new Error('bad_days');
      t.warranty_days = days;
      if (t.status === 'delivered' && t.warranty_start) t.warranty_ends = new Date(Date.parse(t.warranty_start) + days * DAY).toISOString();
      return null;
    },
    set_warranty_void(a) {
      const t = ticketById(a.p_ticket);
      if (!t) throw new Error('ticket_not_found');
      t.warranty_void = !!a.p_void;
      t.warranty_void_reason = a.p_void ? (a.p_reason || null) : null;
      return null;
    },
    claim_warranty(a) {
      const t = findTicket(a.p_ref, a.p_token);
      if (!t) throw new Error('ticket_not_found');
      const b = t.is_warranty && t.parent_ticket_id ? ticketById(t.parent_ticket_id) || t : t;
      const st = warrantyState(b);
      if (st === 'void') throw new Error('warranty_void');
      if (st !== 'active' && st !== 'soon') throw new Error('no_warranty');
      if (!data.warranty_claims.some(c => c.ticket_id === b.id && c.status === 'new')) {
        data.warranty_claims.push({ id: newId('wc'), ticket_id: b.id, claim_ticket_id: null, source: 'customer', note: a.p_note || null, status: 'new', created_at: iso(0), decided_at: null });
      }
      return { ok: true };
    },
    create_warranty_ticket(a) {
      const parent = ticketById(a.p_ticket);
      if (!parent) throw new Error('ticket_not_found');
      if (a.p_claim) {
        const c = data.warranty_claims.find(x => x.id === a.p_claim);
        if (!c || c.status !== 'new') throw new Error('claim_closed');
        c.status = 'accepted'; c.decided_at = iso(0);
        parent.warranty_void = parent.warranty_void; // no-op, keep parent intact
      } else {
        const st = warrantyState(parent);
        if (st === 'void') throw new Error('warranty_void');
        if (st !== 'active' && st !== 'soon' && st !== 'expired') throw new Error('no_warranty');
      }
      const no = Math.max(...tickets().map(t => Number(t.no) || 0)) + 1;
      const id = newId('t');
      const nt = {
        ...clone(parent), id, ref: 'SYP' + no, no, status: 'received', is_warranty: true, parent_ticket_id: parent.id,
        fault: parent.fault || null, public_work: 'شغل ضمان — فحص', part_tier: null, part_used: null, work_done: null,
        photo_before: null, photo_after: null, gallery_details: null, show_in_gallery: false,
        warranty_days: 0, warranty_start: null, warranty_ends: null, warranty_void: false, warranty_void_reason: null,
        received_at: iso(0), expected_at: new Date(Date.now() + DAY).toISOString(), tracking_token: rand(), priority: 0, created_at: iso(0),
      };
      delete nt.id; nt.id = id;
      tickets().push(nt);
      logTicket(nt.id, 'received');
      data.quotations.push({ id: newId('q'), ticket_id: nt.id, version: 1, amount: 0, status: 'approved', decided_at: iso(0), created_at: iso(0) });
      if (a.p_claim) { const c = data.warranty_claims.find(x => x.id === a.p_claim); if (c) c.claim_ticket_id = nt.id; }
      return nt.id;
    },
    reject_warranty_claim(a) {
      const c = data.warranty_claims.find(x => x.id === a.p_claim);
      if (!c || c.status !== 'new') throw new Error('claim_closed');
      c.status = 'rejected'; c.decided_at = iso(0);
      return null;
    },
    add_ticket_update(a) {
      const t = ticketById(a.p_ticket);
      if (!t) throw new Error('ticket_not_found');
      if (!a.p_note || !String(a.p_note).trim()) throw new Error('note_required');
      data.ticket_updates.push({ id: newId('u'), ticket_id: t.id, at_status: t.status, note: String(a.p_note).trim(), photos: a.p_photos || [], idempotency_key: a.p_key, created_at: iso(0) });
      return null;
    },
    delete_ticket_update(a) { data.ticket_updates = data.ticket_updates.filter(u => u.id !== a.p_id); return null; },
    add_review(a) {
      data.reviews.unshift({ id: Math.max(0, ...data.reviews.map(r => Number(r.id) || 0)) + 1, name: a.p_name, stars: Number(a.p_stars), body: a.p_body, approved: false, created_at: iso(0) });
      return null;
    },
  };

  /* ------------------------------------------------------------------- auth */
  const user = { id: 'u-demo', email: 'demo@syana.plus', role: 'authenticated', app_metadata: { role: 'owner' }, user_metadata: { full_name: 'محمد — وضع المعاينة' } };
  const session = { access_token: 'preview-token', refresh_token: 'preview-refresh', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user };

  return {
    from(table: string) { return new Query(table); },
    rpc(name: string, args: any = {}) {
      try {
        const h = handlers[name];
        if (!h) return Promise.resolve({ data: null, error: { message: 'unknown_rpc_' + name } });
        const out = h(args || {});
        emit();
        return Promise.resolve({ data: out === undefined ? null : out, error: null });
      } catch (e: any) {
        return Promise.resolve({ data: null, error: { message: e?.message || String(e) } });
      }
    },
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      getUser: async () => ({ data: { user }, error: null }),
      signInWithPassword: async () => ({ data: { user, session }, error: null }),
      signOut: async () => ({ error: null }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    },
    channel: () => ({ on() { return this; }, subscribe() { return this; } }),
    removeChannel: () => {},
    _data: () => data,
    _subscribe: (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
  };
}

export type PreviewClient = ReturnType<typeof makePreview>;
