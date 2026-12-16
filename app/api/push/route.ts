import webpush from 'web-push';

export const runtime = 'nodejs';

// Called by the database (never by the browser) when a customer answers a price.
export async function POST(req: Request) {
  const { PUSH_SECRET, VAPID_PRIVATE_KEY, NEXT_PUBLIC_VAPID_KEY } = process.env;
  if (!PUSH_SECRET || !VAPID_PRIVATE_KEY || !NEXT_PUBLIC_VAPID_KEY) return new Response('not configured', { status: 500 });
  if (req.headers.get('x-push-secret') !== PUSH_SECRET) return new Response('forbidden', { status: 401 });
  const { subs, ...message } = await req.json();
  webpush.setVapidDetails('mailto:admin@syana.plus', NEXT_PUBLIC_VAPID_KEY, VAPID_PRIVATE_KEY);
  const sent = await Promise.allSettled((subs || []).map((s: any) =>
    webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(message), { TTL: 86400, urgency: 'high' })));
  return Response.json({ sent: sent.filter(r => r.status === 'fulfilled').length, total: sent.length });
}
