// Fine internal detail added on top of each part's outline: chip pins, screws, connectors, ribbons, lens rings.
import { Lines, rrectPts, PartDef } from './model';

export function addDetail(p: PartDef) {
  const l = new Lines();
  const loop = (pts: [number, number, number][]) => pts.forEach((a, i) => l.seg(a, pts[(i + 1) % pts.length]));
  const rect = (x: number, y: number, w: number, h: number, z: number, r = 0.03) => loop(rrectPts(x, y, w, h, r, z));
  const ring = (x: number, y: number, r: number, z: number) => loop(Array.from({ length: 20 }, (_, i) => [x + Math.cos(i * Math.PI / 10) * r, y + Math.sin(i * Math.PI / 10) * r, z] as [number, number, number]));
  for (const { c: [x, y, z], s: [w, h] } of p.boxes) {
    const Z = z + 0.06, chip = (a: number, b: number, k: number) => {
      const cx = x + a * w, cy = y + b * h, d = Math.min(w, h) * k;
      rect(cx, cy, d, d, Z); rect(cx, cy, d * 0.7, d * 0.7, Z + 0.02);
      for (let i = -3; i <= 3; i++) { const o = i * d / 8; for (const s of [-1, 1]) { l.seg([cx + o, cy + s * d / 2, Z], [cx + o, cy + s * d * 0.62, Z]); l.seg([cx + s * d / 2, cy + o, Z], [cx + s * d * 0.62, cy + o, Z]); } }
    };
    const screws = () => { for (const a of [-1, 1]) for (const b of [-1, 1]) { const sx = x + a * w * 0.44, sy = y + b * h * 0.44; ring(sx, sy, 0.045, Z); l.seg([sx - 0.025, sy, Z], [sx + 0.025, sy, Z]); l.seg([sx, sy - 0.025, Z], [sx, sy + 0.025, Z]); } };
    if (p.id === 'board') { chip(-0.18, 0.2, 0.34); chip(0.22, -0.18, 0.28); chip(0.2, 0.24, 0.2); screws();
      for (let i = 0; i < 26; i++) rect(x + ((i * 37) % 17 / 17 - 0.5) * w * 0.85, y + ((i * 53) % 23 / 23 - 0.5) * h * 0.85, 0.07, 0.035, Z, 0.005); }
    else if (p.id === 'battery') { rect(x, y, w * 0.9, h * 0.94, Z, 0.08); rect(x, y + h * 0.54, w * 0.35, 0.14, Z);
      for (const a of [-0.2, 0.2]) rect(x + a * w, y - h * 0.53, 0.16, 0.18, Z);
      for (let i = 0; i < 4; i++) l.seg([x - w * 0.3, y - i * 0.13, Z], [x + w * (0.3 - i * 0.08), y - i * 0.13, Z]); }
    else if (p.id === 'camera' || p.id === 'selfie') { const r = Math.min(w, h) * (p.id === 'camera' ? 0.2 : 0.42);
      for (const [a, b] of p.id === 'camera' ? [[-0.23, 0.23], [-0.23, -0.23], [0.23, 0]] : [[0, 0]]) for (const k of [1, 0.78, 0.52, 0.22]) ring(x + a * w, y + b * h, r * k, Z + (1 - k) * 0.12); }
    else if (p.id === 'screen' || p.id === 'back') { screws(); rect(x, y, w * 0.94, h * 0.96, z, 0.3); }
    else if (p.id === 'speaker' || p.id === 'earpiece' || p.id === 'mic') { for (let i = -3; i <= 3; i++) ring(x + i * w * 0.11, y, Math.min(w, h) * 0.07, Z); }
    else if (p.id === 'port') { for (let i = -4; i <= 4; i++) l.seg([x + i * w * 0.07, y - h * 0.15, Z], [x + i * w * 0.07, y + h * 0.15, Z]); screws(); }
    // flex cable running toward the board
    if (['port', 'camera', 'selfie', 'speaker', 'earpiece'].includes(p.id)) for (const o of [-0.05, 0, 0.05]) { const up = y < 0 ? 1 : -1; l.seg([x + o, y + up * h / 2, z], [x + o, y + up * (h / 2 + 0.35), z]); l.seg([x + o, y + up * (h / 2 + 0.35), z], [x + o + 0.18, y + up * (h / 2 + 0.55), z]); }
  }
  p.faint.push(...l.a); p.main.push(...l.a.slice(0, Math.floor(l.a.length / 12) * 6));
}
