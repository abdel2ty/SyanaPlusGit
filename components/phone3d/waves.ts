// Ad-style waves that flow in from the left and the right edges and wrap around the phone, plus a few soft rings that spread out
// from it. Plain 2D canvas, drawn behind the 3D phone. Stops by itself when `alive()` turns false or the tab is hidden.
type Pt = { x: number; y: number };
const LINES = 7;

export function startWaves(cv: HTMLCanvasElement, getCenter: () => Pt | null, alive: () => boolean, reduced: boolean) {
  const ctx = cv.getContext('2d'); if (!ctx) return () => {};
  let raf = 0, W = 0, H = 0, dpr = 1;
  const fit = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    const w = cv.clientWidth, h = cv.clientHeight;
    if (w === W && h === H) return; W = w; H = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  };
  const ease = (x: number) => x * x * (3 - 2 * x);

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden) return;
    if (!alive()) { ctx.clearRect(0, 0, cv.width, cv.height); return; }
    fit(); if (!W) return;
    const t = reduced ? 3 : now / 1000, c = getCenter() || { x: W / 2, y: H / 2 }, half = Math.max(160, Math.min(c.x, W - c.x));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);

    // soft rings spreading out from the phone, like a signal being sent
    for (let j = 0; j < 3; j++) {
      const p = (t * 0.16 + j / 3) % 1, rx = 120 + p * half * 1.05, ry = 150 + p * Math.min(H * 0.5, half * 0.8);
      ctx.beginPath(); ctx.ellipse(c.x, c.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(31,154,211,${(1 - p) * (1 - p) * 0.32})`; ctx.lineWidth = 2; ctx.stroke();
    }

    // wave ribbons: one family per side; crests travel toward the phone and the lines pull together as they reach it
    for (const side of [-1, 1]) {
      const x0 = side < 0 ? 0 : W, x1 = c.x + side * 58;              // from the screen edge to just behind the phone body
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      g.addColorStop(0, 'rgba(31,154,211,0)'); g.addColorStop(0.3, 'rgba(31,154,211,.5)'); g.addColorStop(0.8, 'rgba(13,74,110,.42)'); g.addColorStop(1, 'rgba(13,74,110,0)');
      const span = Math.abs(x1 - x0), ys: number[][] = [];
      for (let i = 0; i < LINES; i++) {
        const off = (i - (LINES - 1) / 2) * 30, amp = 20 + (i % 3) * 11, k = 0.0105 + i * 0.0011, sp = 1.25 + i * 0.13, ph = i * 0.95 + (side < 0 ? 0 : 1.7);
        const pts: number[] = [];
        ctx.beginPath();
        for (let s = 0; s <= 64; s++) {
          const u = s / 64, x = x0 + (x1 - x0) * u, d = (1 - u) * span;      // d: distance from the phone, grows toward the edge
          const pull = 0.3 + 0.7 * ease(Math.min(1, d / span)), env = 0.4 + 0.6 * pull;
          const y = c.y + off * pull + Math.sin(k * d + sp * t + ph) * amp * env;
          pts.push(y); s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ys.push(pts);
        ctx.strokeStyle = g; ctx.lineWidth = i % 2 ? 1.6 : 2.6; ctx.globalAlpha = 0.55 + 0.45 * (1 - Math.abs(i - (LINES - 1) / 2) / LINES); ctx.stroke();
      }
      // a faint filled band between the outer lines gives the waves body
      ctx.globalAlpha = 0.16; ctx.fillStyle = g; ctx.beginPath();
      for (let s = 0; s <= 64; s++) { const x = x0 + (x1 - x0) * (s / 64); s ? ctx.lineTo(x, ys[0][s]) : ctx.moveTo(x, ys[0][s]); }
      for (let s = 64; s >= 0; s--) ctx.lineTo(x0 + (x1 - x0) * (s / 64), ys[LINES - 1][s]);
      ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    }
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
