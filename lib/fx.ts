export function sound(kind: 'tap'|'ok'|'bad') {
  if (typeof window === 'undefined' || localStorage.getItem('mute')) return;
  const w = window as any; const a: AudioContext = w.ac ||= new AudioContext(); a.resume();
  kind = (['tap','ok','bad'].includes(kind) ? kind : 'tap') as typeof kind;
  const notes = { tap:[520], ok:[660,880,1320], bad:[220,165] }[kind];
  notes.forEach((f,i) => { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i*0.08;
    o.type = kind==='bad' ? 'square' : 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(kind==='tap'?0.03:0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t+0.12);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t+0.13); });
}
export function toast(text: string, ok = true) {
  const d = document.createElement('div'); d.className = 'toast' + (ok?'':' bad'); d.textContent = text; d.setAttribute('role','status');
  document.body.append(d); setTimeout(() => d.remove(), ok?2500:6000);
}
// A status change on the customer's own device: buzz, beep, flash the tab title, and show a system notice if the tab is in the background and the visitor allowed it.
export function notify(title: string, body = '') {
  if (typeof window === 'undefined') return;
  try { navigator.vibrate?.([140, 70, 140]); } catch {}
  sound('ok');
  if (document.hidden) {
    const old = document.title; document.title = '● ' + title;
    const back = () => { if (!document.hidden) { document.title = old; document.removeEventListener('visibilitychange', back); } };
    document.addEventListener('visibilitychange', back);
    try { if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body, icon: '/icon-192.png', tag: 'syana-status' }); } catch {}
  }
}
