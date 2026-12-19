// Messages stack in one corner (newest last, at most three) instead of covering each other. Errors are announced at once; a tap dismisses.
export function toast(text: string, ok = true) {
  let box = document.querySelector<HTMLElement>('.toasts');
  if (!box) { box = document.createElement('div'); box.className = 'toasts'; document.body.append(box); }
  while (box.children.length >= 3) box.firstElementChild!.remove();
  const d = document.createElement('div'); d.className = 'toast' + (ok?'':' bad'); d.textContent = text; d.setAttribute('role', ok ? 'status' : 'alert');
  d.addEventListener('click', () => d.remove());
  box.append(d); setTimeout(() => d.remove(), ok?2500:6000);
}
// A status change on the customer's own device: buzz, flash the tab title, and show a system notice if the tab is in the background and the visitor allowed it.
export function notify(title: string, body = '') {
  if (typeof window === 'undefined') return;
  try { navigator.vibrate?.([140, 70, 140]); } catch {}
  if (document.hidden) {
    const old = document.title; document.title = '● ' + title;
    const back = () => { if (!document.hidden) { document.title = old; document.removeEventListener('visibilitychange', back); } };
    document.addEventListener('visibilitychange', back);
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body, icon: '/icon-192.png', tag: 'syana-status' }); } catch {}
  }
}
