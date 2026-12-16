// Geometry of the 3D phone, as plain arrays of line segments (x1,y1,z1,x2,y2,z2 ...).
// No three.js in this file, so the model can be inspected or previewed anywhere.
// Axes: x to the right, y up, z toward the viewer (z+ = the screen side). Units are roughly 1 = 20 mm.
export const W = 3.6, H = 7.4;
export type V3 = [number, number, number];

export class Lines {
  a: number[] = [];
  seg(p: V3, q: V3) { this.a.push(p[0], p[1], p[2], q[0], q[1], q[2]); return this; }
  poly(pts: V3[], close = false) {
    for (let i = 0; i < pts.length - 1; i++) this.seg(pts[i], pts[i + 1]);
    if (close && pts.length > 2) this.seg(pts[pts.length - 1], pts[0]);
    return this;
  }
  /** rounded rectangle outline in the XY plane at depth z */
  rrect(cx: number, cy: number, w: number, h: number, r: number, z: number) { return this.poly(rrectPts(cx, cy, w, h, r, z), true); }
  circle(cx: number, cy: number, r: number, z: number, n = 28) {
    const p: V3[] = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; p.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r, z]); }
    return this.poly(p, true);
  }
  /** rounded box: front and back outlines plus the edges between them */
  rbox(cx: number, cy: number, cz: number, w: number, h: number, d: number, r: number) {
    const f = rrectPts(cx, cy, w, h, r, cz + d / 2), b = rrectPts(cx, cy, w, h, r, cz - d / 2);
    this.poly(f, true); this.poly(b, true);
    const per = f.length / 4;
    for (let k = 0; k < 4; k++) for (const j of [k * per, k * per + per - 1]) this.seg(f[j], b[j]);
    return this;
  }
  box(cx: number, cy: number, cz: number, w: number, h: number, d: number) { return this.rbox(cx, cy, cz, w, h, d, 0.0001); }
  cyl(cx: number, cy: number, cz: number, r: number, d: number, n = 28) {
    this.circle(cx, cy, r, cz + d / 2, n); this.circle(cx, cy, r, cz - d / 2, n);
    for (let k = 0; k < 4; k++) { const t = k * Math.PI / 2; this.seg([cx + Math.cos(t) * r, cy + Math.sin(t) * r, cz + d / 2], [cx + Math.cos(t) * r, cy + Math.sin(t) * r, cz - d / 2]); }
    return this;
  }
  /** polygon slab (a circuit board): front outline, back outline and the edges between */
  slab(pts: [number, number][], cz: number, d: number) {
    const f: V3[] = pts.map(([x, y]) => [x, y, cz + d / 2]), b: V3[] = pts.map(([x, y]) => [x, y, cz - d / 2]);
    this.poly(f, true); this.poly(b, true);
    for (let i = 0; i < pts.length; i++) this.seg(f[i], b[i]);
    return this;
  }
  /** short pins sticking out of every side of a chip */
  pins(cx: number, cy: number, w: number, h: number, z: number, n: number, len = 0.1) {
    for (let i = 0; i < n; i++) {
      const u = -w / 2 + w * (i + 0.5) / n, v = -h / 2 + h * (i + 0.5) / n;
      this.seg([cx + u, cy + h / 2, z], [cx + u, cy + h / 2 + len, z]); this.seg([cx + u, cy - h / 2, z], [cx + u, cy - h / 2 - len, z]);
      this.seg([cx - w / 2, cy + v, z], [cx - w / 2 - len, cy + v, z]); this.seg([cx + w / 2, cy + v, z], [cx + w / 2 + len, cy + v, z]);
    }
    return this;
  }
}

export function rrectPts(cx: number, cy: number, w: number, h: number, r: number, z: number, n = 5): V3[] {
  r = Math.max(0.0001, Math.min(r, w / 2 - 0.0001, h / 2 - 0.0001));
  const out: V3[] = [], hw = w / 2 - r, hh = h / 2 - r;
  const corners: [number, number, number][] = [[cx + hw, cy + hh, 0], [cx - hw, cy + hh, 90], [cx - hw, cy - hh, 180], [cx + hw, cy - hh, 270]];
  for (const [x, y, a0] of corners) for (let i = 0; i <= n; i++) {
    const t = (a0 + (90 * i) / n) * Math.PI / 180; out.push([x + Math.cos(t) * r, y + Math.sin(t) * r, z]);
  }
  return out;
}

export interface Box { c: V3; s: [number, number] }
export interface PartDef { id: string; name: string; layer: number; main: number[]; faint: number[]; anchor: V3; boxes: Box[] }

/** Layers from the front of the phone to the back. */
export const LAYERS = ['الشاشة', 'البطارية', 'البوردة', 'الكاميرا', 'الضهر'];

function part(id: string, name: string, layer: number, anchor: V3, boxes: Box[], draw: (m: Lines, f: Lines) => void): PartDef {
  const m = new Lines(), f = new Lines(); draw(m, f);
  return { id, name, layer, main: m.a, faint: f.a, anchor, boxes };
}

export const PARTS: PartDef[] = [
  // ---------- layer 0: glass, touch sensor and display ----------
  part('screen', 'الشاشة', 0, [0.7, -1.2, 0.06], [{ c: [0, -0.2, 0.05], s: [3.4, 6.5] }], (m, f) => {
    m.rbox(0, 0, 0, 3.5, 7.3, 0.1, 0.52);
    m.rrect(0, 0, 3.28, 6.9, 0.4, 0.02);
    m.rrect(0, -3.2, 1.0, 0.05, 0.025, 0.05);
    for (let i = -3; i <= 3; i++) f.seg([i * 0.4, -3.3, 0], [i * 0.4, 3.3, 0]);
    for (let j = -5; j <= 5; j++) f.seg([-1.55, j * 0.6, 0], [1.55, j * 0.6, 0]);
    f.seg([-1.35, 1.9, 0.03], [-0.2, 3.2, 0.03]); f.seg([-1.35, 1.1, 0.03], [0.35, 3.0, 0.03]);
    f.rrect(0, -3.4, 1.3, 0.5, 0.1, -0.06); f.rrect(0, -3.1, 0.6, 0.12, 0.03, -0.06);
  }),
  part('selfie', 'كاميرا السيلفي', 0, [0.38, 3.12, 0.06], [{ c: [0, 3.12, 0.09], s: [1.4, 0.5] }], (m, f) => {
    m.rrect(0, 3.12, 1.15, 0.32, 0.16, 0.05);
    m.circle(0.38, 3.12, 0.11, 0.05, 20); m.circle(0.38, 3.12, 0.055, 0.05, 14);
    m.circle(-0.1, 3.12, 0.035, 0.05, 10); m.circle(-0.28, 3.12, 0.025, 0.05, 10);
    f.cyl(0.38, 3.12, -0.04, 0.09, 0.08, 16);
  }),
  part('earpiece', 'سماعة المكالمات', 0, [0, 3.55, 0.06], [{ c: [0, 3.55, 0.09], s: [1.1, 0.26] }], (m, f) => {
    m.rrect(0, 3.55, 0.85, 0.07, 0.035, 0.05);
    m.rbox(0, 3.5, -0.08, 1.0, 0.2, 0.1, 0.05);
    f.seg([-0.3, 3.5, -0.03], [0.3, 3.5, -0.03]);
  }),
  // ---------- layer 1: battery ----------
  part('battery', 'البطارية', 1, [0, -0.6, 0.08], [{ c: [0, -0.6, 0], s: [2.75, 3.6] }], (m, f) => {
    m.rbox(0, -0.6, 0, 2.75, 3.6, 0.14, 0.14);
    m.rrect(0, -0.6, 2.5, 3.35, 0.1, 0.07);
    m.rbox(0, 1.31, 0, 0.8, 0.22, 0.06, 0.03);
    m.seg([0, 1.42, 0], [0, 2.05, 0]);
    m.poly([[0.1, 0.55, 0.07], [-0.35, -0.45, 0.07], [0, -0.45, 0.07], [-0.15, -1.55, 0.07], [0.4, -0.3, 0.07], [0.05, -0.3, 0.07]], true);
    m.rrect(-0.55, -2.72, 0.22, 0.6, 0.05, 0); m.rrect(0.55, -2.72, 0.22, 0.6, 0.05, 0);
    f.seg([-0.9, -2.0, 0.07], [0.9, -2.0, 0.07]); f.seg([-0.9, -2.15, 0.07], [0.2, -2.15, 0.07]);
  }),
  part('taptic', 'محرك الاهتزاز', 1, [1.22, -3.0, 0.11], [{ c: [1.22, -3.0, 0], s: [0.9, 0.55] }], (m, f) => {
    m.rbox(1.22, -3.0, 0, 0.9, 0.55, 0.2, 0.27);
    m.circle(1.22, -3.0, 0.14, 0.1, 18);
    f.poly([[0.62, -2.85, 0], [0.55, -3.0, 0], [0.62, -3.15, 0]]); f.poly([[1.82, -2.85, 0], [1.89, -3.0, 0], [1.82, -3.15, 0]]);
  }),
  // ---------- layer 2: logic board and everything soldered to it ----------
  part('board', 'البوردة', 2, [-0.85, 2.85, 0.12], [{ c: [0, 2.7, 0], s: [3.3, 1.7] }], (m, f) => {
    m.slab([[-1.65, 3.4], [1.65, 3.4], [1.65, 1.75], [0.65, 1.75], [0.65, 2.05], [-1.65, 2.05]], 0, 0.06);
    const chip = (x: number, y: number, w: number, h: number, pins: number) => {
      m.rbox(x, y, 0.08, w, h, 0.1, 0.05); m.pins(x, y, w, h, 0.06, pins, 0.1);
    };
    chip(-0.85, 2.85, 0.9, 0.9, 5); m.rrect(-0.85, 2.85, 0.55, 0.55, 0.04, 0.14); m.circle(-1.17, 2.53, 0.03, 0.14, 8);
    chip(0.35, 3.0, 0.65, 0.5, 4); chip(1.2, 3.0, 0.55, 0.7, 4); chip(0.3, 2.45, 0.5, 0.42, 3);
    chip(1.2, 2.3, 0.5, 0.35, 3); chip(-0.85, 2.25, 0.55, 0.3, 3);
    m.rbox(0, 2.0, 0.06, 0.5, 0.12, 0.06, 0.02);
    for (const [x, y] of [[-1.5, 3.25], [1.5, 3.25], [-1.5, 2.2], [1.0, 1.9]]) m.circle(x, y, 0.07, 0.04, 10);
    f.rrect(0.75, 2.7, 1.8, 1.55, 0.08, 0.04);
  }),
  part('port', 'منفذ الشحن', 2, [0, -3.52, 0.12], [{ c: [0, -3.45, 0], s: [1.6, 0.6] }], (m, f) => {
    m.slab([[-0.75, -3.65], [0.75, -3.65], [0.75, -3.15], [-0.75, -3.15]], 0, 0.05);
    m.rbox(0, -3.52, 0, 0.95, 0.28, 0.2, 0.14);
    m.rrect(0, -3.52, 0.7, 0.08, 0.04, 0.1);
    for (let i = -3; i <= 3; i++) f.seg([i * 0.1, -3.45, 0.1], [i * 0.1, -3.4, 0.1]);
  }),
  part('mic', 'المايك', 2, [0.95, -3.58, 0.08], [{ c: [0.95, -3.58, 0.05], s: [0.4, 0.3] }, { c: [1.1, 3.62, 0.05], s: [0.4, 0.3] }], (m, f) => {
    m.cyl(0.95, -3.58, 0, 0.07, 0.08, 14); m.circle(0.95, -3.58, 0.03, 0.04, 8);
    m.cyl(1.1, 3.62, 0, 0.06, 0.08, 14);
    f.seg([0.95, -3.65, 0], [0.95, -3.7, 0]); f.seg([1.1, 3.68, 0], [1.1, 3.7, 0]);
  }),
  part('speaker', 'السماعة الخارجية', 2, [-1.2, -3.35, 0.13], [{ c: [-1.2, -3.35, 0], s: [0.8, 0.6] }], (m, f) => {
    m.rbox(-1.2, -3.35, 0, 0.7, 0.55, 0.22, 0.1);
    m.rrect(-1.2, -3.35, 0.45, 0.3, 0.06, 0.11);
    for (const x of [-1.45, -1.3, -1.15, -1.0]) m.seg([x, -3.62, 0], [x, -3.7, 0]);
    f.circle(-1.2, -3.35, 0.09, 0.11, 12);
  }),
  part('sim', 'درج الشريحة', 2, [1.33, 1.48, 0.06], [{ c: [1.33, 1.48, 0], s: [1.0, 0.5] }], (m, f) => {
    m.rbox(1.33, 1.48, 0, 0.9, 0.44, 0.08, 0.06);
    m.poly([[1.08, 1.64, 0.04], [1.58, 1.64, 0.04], [1.58, 1.32, 0.04], [1.18, 1.32, 0.04], [1.08, 1.42, 0.04]], true);
    m.circle(1.7, 1.48, 0.03, 0.04, 8);
    f.seg([1.25, 1.4, 0.04], [1.5, 1.4, 0.04]); f.seg([1.25, 1.48, 0.04], [1.5, 1.48, 0.04]); f.seg([1.25, 1.56, 0.04], [1.5, 1.56, 0.04]);
  }),
  part('buttons', 'الأزرار', 2, [1.82, 0.35, 0.06], [{ c: [1.82, 0.35, 0], s: [0.4, 1.0] }, { c: [-1.82, 1.3, 0], s: [0.4, 0.7] }, { c: [-1.82, 0.55, 0], s: [0.4, 0.7] }, { c: [-1.82, 2.1, 0], s: [0.4, 0.4] }], (m, f) => {
    m.rbox(1.82, 0.35, 0, 0.08, 0.85, 0.1, 0.03);
    m.rbox(-1.82, 1.3, 0, 0.08, 0.55, 0.1, 0.03); m.rbox(-1.82, 0.55, 0, 0.08, 0.55, 0.1, 0.03);
    m.rbox(-1.82, 2.1, 0, 0.08, 0.25, 0.1, 0.03);
    f.poly([[1.78, 0.35, 0], [1.55, 0.35, 0], [1.55, 1.2, 0]]);
    f.poly([[-1.78, 1.3, 0], [-1.55, 1.3, 0], [-1.55, 1.9, 0]]); f.poly([[-1.78, 0.55, 0], [-1.55, 0.55, 0], [-1.55, 1.3, 0]]);
  }),
  // ---------- layer 3: rear cameras ----------
  part('camera', 'الكاميرات الخلفية', 3, [1.25, 3.1, -0.22], [{ c: [0.85, 2.7, -0.05], s: [1.65, 1.75] }], (m, f) => {
    m.rbox(0.85, 2.7, 0, 1.65, 1.75, 0.12, 0.4);
    for (const [x, y] of [[1.25, 3.1], [1.25, 2.35], [0.5, 2.72]]) {
      m.cyl(x, y, -0.08, 0.3, 0.26, 24); m.circle(x, y, 0.2, -0.21, 20); m.circle(x, y, 0.1, -0.21, 14);
      f.seg([x - 0.14, y + 0.1, -0.21], [x - 0.06, y + 0.17, -0.21]);
    }
    m.circle(0.55, 3.4, 0.1, -0.01, 14); m.circle(0.55, 3.4, 0.05, -0.01, 10);
    m.circle(0.55, 2.1, 0.045, -0.01, 10);
    f.seg([0.85, 1.82, 0], [0.85, 1.6, 0]); f.rrect(0.85, 1.55, 0.3, 0.1, 0.02, 0);
  }),
  // ---------- layer 4: back glass and frame ----------
  part('back', 'الضهر والإطار', 4, [-1.1, -2.4, -0.1], [{ c: [0, 0, -0.08], s: [3.6, 7.4] }], (m, f) => {
    m.rbox(0, 0, 0.09, 3.6, 7.4, 0.34, 0.56);
    m.rrect(0, 0, 3.44, 7.24, 0.48, 0.26);
    m.rrect(0.85, 2.7, 1.8, 1.9, 0.42, -0.08);
    f.rrect(0, 0, 3.1, 6.9, 0.35, 0);
    f.seg([-1.4, -2.9, -0.08], [-0.6, -2.9, -0.08]);
  }),
  part('antenna', 'الهوائيات', 4, [-1.66, 2.75, 0.09], [{ c: [-1.7, 2.75, -0.07], s: [0.4, 0.4] }, { c: [1.7, -2.75, -0.07], s: [0.4, 0.4] }, { c: [-1.15, 3.6, -0.07], s: [0.4, 0.4] }, { c: [1.15, -3.6, -0.07], s: [0.4, 0.4] }], (m, f) => {
    for (const s of [-1, 1]) {
      m.seg([s * 1.8, s * 2.75, 0.09], [s * 1.66, s * 2.75, 0.09]);
      m.seg([s * -1.15, s * 3.7, 0.09], [s * -1.15, s * 3.56, 0.09]);
      f.poly([[s * 1.66, s * 2.75, 0.02], [s * 1.5, s * 2.75, 0.02], [s * 1.5, s * 3.1, 0.02], [s * 1.2, s * 3.1, 0.02], [s * 1.2, s * 3.45, 0.02]]);
    }
  }),
  part('coil', 'الشحن اللاسلكي', 4, [0, -0.6, -0.07], [{ c: [0, -0.6, -0.06], s: [2.4, 2.4] }], (m, f) => {
    for (const r of [0.35, 0.55, 0.75, 0.95, 1.15]) m.circle(0, -0.6, r, -0.06, 36);
    m.poly([[0, -1.75, -0.06], [0, -2.6, -0.06], [0.45, -2.6, -0.06]]);
    m.rrect(0.5, -2.6, 0.3, 0.12, 0.02, -0.06);
    f.circle(0, -0.6, 0.12, -0.06, 12);
  }),
];

export const PART_IDS = PARTS.map(p => p.id);

/** The body of every part, used to paint the faulty one solid red. r: rounded rectangles [x, y, width, height, radius]. */
export interface Solid { r?: [number, number, number, number, number][]; poly?: [number, number][]; ring?: [number, number, number, number]; z0: number; z1: number }
export const SOLIDS: Record<string, Solid> = {
  screen: { r: [[0, 0, 3.28, 6.9, 0.4]], z0: -0.04, z1: 0.04 },
  selfie: { r: [[0, 3.12, 1.15, 0.36, 0.18]], z0: -0.04, z1: 0.05 },
  earpiece: { r: [[0, 3.5, 1.0, 0.22, 0.1]], z0: -0.12, z1: 0.04 },
  battery: { r: [[0, -0.6, 2.75, 3.6, 0.14]], z0: -0.07, z1: 0.07 },
  taptic: { r: [[1.22, -3.0, 0.9, 0.55, 0.27]], z0: -0.1, z1: 0.1 },
  board: { poly: [[-1.65, 3.4], [1.65, 3.4], [1.65, 1.75], [0.65, 1.75], [0.65, 2.05], [-1.65, 2.05]], z0: -0.03, z1: 0.03 },
  port: { r: [[0, -3.42, 1.5, 0.5, 0.12]], z0: -0.1, z1: 0.1 },
  mic: { r: [[0.95, -3.58, 0.32, 0.32, 0.16], [1.1, 3.62, 0.32, 0.32, 0.16]], z0: -0.04, z1: 0.04 },
  speaker: { r: [[-1.2, -3.35, 0.7, 0.55, 0.1]], z0: -0.11, z1: 0.11 },
  sim: { r: [[1.33, 1.48, 0.9, 0.44, 0.06]], z0: -0.04, z1: 0.04 },
  buttons: { r: [[1.82, 0.35, 0.2, 0.85, 0.08], [-1.82, 1.3, 0.2, 0.55, 0.08], [-1.82, 0.55, 0.2, 0.55, 0.08], [-1.82, 2.1, 0.2, 0.25, 0.08]], z0: -0.05, z1: 0.05 },
  camera: { r: [[0.85, 2.7, 1.65, 1.75, 0.4]], z0: -0.06, z1: 0.06 },
  back: { r: [[0, 0, 3.6, 7.4, 0.56]], z0: -0.08, z1: 0.26 },
  antenna: { r: [[1.72, 2.75, 0.24, 0.55, 0.1], [-1.72, -2.75, 0.24, 0.55, 0.1], [-1.15, 3.62, 0.55, 0.22, 0.1], [1.15, -3.62, 0.55, 0.22, 0.1]], z0: 0.04, z1: 0.14 },
  coil: { ring: [0, -0.6, 0.28, 1.2], z0: -0.08, z1: -0.04 },
};
