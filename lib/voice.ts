'use client';
// Voice lines and effect sounds for the 3D phone. Everything respects one saved choice: 'snd' = 'on' | 'off'.
const KEY = 'snd';
export type Pref = 'on' | 'off' | null;
export const getPref = (): Pref => { try { const v = localStorage.getItem(KEY); return v === 'on' || v === 'off' ? v : null; } catch { return null; } };
export const setPref = (p: 'on' | 'off') => { try { localStorage.setItem(KEY, p); p === 'off' ? localStorage.setItem('mute', '1') : localStorage.removeItem('mute'); } catch {} };

/** One spoken piece of a caption: `text` is said between seconds t[0] and t[1] of the audio file (measured from the file itself). */
export interface Cue { t: [number, number]; text: string }
export interface Part { who: number; text: string; from: number; to: number; sync?: [number, number][] }
// Characters that take no time to say: vowel marks and the tatweel stretch. Digits are read out as whole words ("15" is "خمستاشر"), so they weigh more.
const weight = (c: string) => /[\u064B-\u0652\u0640]/.test(c) ? 0 : /\d/.test(c) ? 3.5 : /[\s،,.؟?!:]/.test(c) ? 0.4 : 1;
/**
 * Turns the spoken pieces into a time -> "how much of the text is visible" map.
 * Inside a piece the text follows the voice word by word; between pieces (the pauses) it holds still,
 * so the first letter of the next sentence never shows before the voice starts it.
 */
export function syncFrom(text: string, cues: Cue[]): [number, number][] {
  const m: [number, number][] = [[0, 0]]; let at = 0;
  for (const c of cues) {
    const i = text.indexOf(c.text, at); if (i < 0) continue;            // a piece that doesn't match the text is skipped, never breaks the caption
    const [a, b] = c.t, w = [...c.text].map(weight), sum = w.reduce((x, y) => x + y, 0) || 1;
    m.push([a, i / text.length]);
    let acc = 0;
    for (let k = 0; k < w.length; k++) { acc += w[k]; if (k === w.length - 1 || /\s/.test(c.text[k + 1] ?? ' ')) m.push([a + (b - a) * (acc / sum), (i + k + 1) / text.length]); }
    m.push([b, (i + c.text.length) / text.length]); at = i + c.text.length;
  }
  return m.sort((x, y) => x[0] - y[0]);
}
const said = (who: number, text: string, cues: Cue[], from = 0, to = 999): Part => ({ who, text, from, to, sync: syncFrom(text, cues) });
export interface Line { src: string; parts: Part[]; fade?: number; boost?: number }
/** The phone lab: file 1 holds two voices (the second starts at 7.85 s), file 2 is the second voice again. */
export const LAB: Line[] = [
  { src: '/sfx/v12.mp3', parts: [
    said(0, 'أنا مبقولش الشغل وحش ياسطى حامد. لو أي حد في مصر هيعمل الشغل ده، بصراحة مش هياخد أكتر من 15 ألف جنيه.', [
      { t: [0.58, 2.71], text: 'أنا مبقولش الشغل وحش ياسطى' },
      { t: [3.0, 3.2], text: 'حامد.' },
      { t: [3.87, 5.12], text: 'لو أي حد في مصر هيعمل الشغل ده،' },
      { t: [5.33, 7.76], text: 'بصراحة مش هياخد أكتر من 15 ألف جنيه.' }], 0, 7.85),
    said(1, 'وأنا مش أي صنايعي في مصر.', [{ t: [7.99, 9.37], text: 'وأنا مش أي صنايعي في مصر.' }], 7.85)] },
  { src: '/sfx/v3.mp3', parts: [said(1, 'تقريبًا كده اللي دلّك على رضوان البرنس نسي يدلّك على سعره.', [{ t: [0.11, 3.03], text: 'تقريبًا كده اللي دلّك على رضوان البرنس نسي يدلّك على سعره.' }])] },
];
/** The before / after gallery: its own voice line (public/sfx/ba.mp3), the workshop speaking to the customer.
 *  The file says the first half by 2.58 s, stays silent until 4.01 s, then says the rest: the text waits through that pause. */
export const BEFORE_AFTER: Line[] = [
  { src: '/sfx/ba.mp3', fade: 0.7, boost: 2.6, parts: [said(1, 'دا شكل الحديدة بتاعتك وانت بتسلمهالي يا بيه، الظاهر إنك نسيت شكلها.', [
    { t: [0.30, 2.58], text: 'دا شكل الحديدة بتاعتك وانت بتسلمهالي يا بيه،' },
    { t: [4.01, 5.07], text: 'الظاهر إنك نسيت شكلها.' }])] },
];

const ctx = (): AudioContext | null => {
  const w = window as any;
  if (!w.ac) { try { w.ac = new (window.AudioContext || w.webkitAudioContext)(); } catch { return null; } }
  return w.ac;
};
/** Call from a tap: browsers only allow sound after one. */
export function unlock() {
  const c = ctx(); if (!c) return; c.resume?.();
  try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, 22050); s.connect(c.destination); s.start(0); } catch {}
}

export interface VoiceHooks { onCaption: (c: { who: number; text: string } | null) => void; onProgress: (ratio: number) => void; onLevel: (level: number) => void; onEnd: () => void }
/** Plays the lines one after another. Returns a stop function. */
export function playVoices(h: VoiceHooks, lines: Line[] = LAB) {
  let stopped = false, i = 0, a: HTMLAudioElement | null = null, raf = 0, to: any = 0, line: Line | null = null, part = -1;
  const c = ctx(); c?.resume?.();
  let an: AnalyserNode | null = null, lim: DynamicsCompressorNode | null = null, buf: Uint8Array | null = null, boost = 1;
  if (c && c.state === 'running') { try { an = c.createAnalyser(); an.fftSize = 256; an.connect(c.destination); lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = 0.003; lim.release.value = 0.2; lim.connect(an); buf = new Uint8Array(an.fftSize); } catch { an = null; } }
  const tick = () => {
    if (stopped) return; raf = requestAnimationFrame(tick);
    let l = 0;
    if (an && buf) { an.getByteTimeDomainData(buf as any); let s = 0; for (const v of buf) { const d = (v - 128) / 128; s += d * d; } l = Math.min(1, Math.sqrt(s / buf.length) * 3.2 / boost); }
    else if (a && !a.paused) l = 0.4 + 0.3 * Math.sin(performance.now() / 90);
    h.onLevel(l);
    if (a && line && a.duration) {
      // the file ends in silence: bring the voice down smoothly over its last moments
      if (line.fade) { const left = a.duration - a.currentTime; a.volume = left >= line.fade ? 1 : Math.max(0, left / line.fade); }
      const t = a.currentTime, k = Math.max(0, line.parts.findIndex(p => t >= p.from && t < p.to));
      if (k !== part) { part = k; h.onCaption({ who: line.parts[k].who, text: line.parts[k].text }); }
      const p = line.parts[k], end = Math.min(p.to, a.duration);
      let r = Math.min(1, Math.max(0, (t - p.from) / Math.max(0.1, end - p.from)));
      if (p.sync) { const m = p.sync; r = t <= m[0][0] ? m[0][1] : t >= m[m.length - 1][0] ? m[m.length - 1][1] : 0; for (let j = 1; j < m.length; j++) if (t < m[j][0]) { r = m[j - 1][1] + (m[j][1] - m[j - 1][1]) * ((t - m[j - 1][0]) / (m[j][0] - m[j - 1][0])); break; } }
      h.onProgress(r);
    }
  };
  const stop = () => { if (stopped) return; stopped = true; clearTimeout(to); cancelAnimationFrame(raf); try { a?.pause(); } catch {} h.onLevel(0); };
  const next = () => {
    if (stopped) return;
    if (i >= lines.length) { h.onEnd(); stop(); return; }
    line = lines[i++]; part = -1; a = new Audio(line.src); a.preload = 'auto';
    boost = line.boost || 1;
    // a line can be louder than the audio element's own maximum: gain first, then a limiter so it never clips
    if (an && lim) { try { const src = c!.createMediaElementSource(a); if (boost > 1) { const g = c!.createGain(); g.gain.value = boost; src.connect(g); g.connect(lim); } else src.connect(an); } catch {} }
    a.onended = () => { h.onProgress(1); to = setTimeout(next, 380); };
    a.onerror = () => stop();
    a.play().catch(() => stop());
  };
  raf = requestAnimationFrame(tick); next();
  return stop;
}

const on = () => getPref() === 'on';
/** Soft rising air sweep while the phone stands up. */
export function whoosh() {
  const c = ctx(); if (!c || c.state !== 'running' || !on()) return;
  const t = c.currentTime, dur = 0.9, n = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate), d = n.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  const s = c.createBufferSource(); s.buffer = n;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(250, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.7);
  const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
}
/** Low thump when the phone lands upright. */
export function thud() {
  const c = ctx(); if (!c || c.state !== 'running' || !on()) return;
  const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.25);
  g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.32);
}
