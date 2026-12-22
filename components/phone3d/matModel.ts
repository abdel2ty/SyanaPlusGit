import * as THREE from 'three';

// A silicone heat-insulating repair mat, modelled on the one used on real repair benches (the S-160 type):
// raised rim, a tool tray along the top with a row of screwdriver holes, a paste pot, a magnetiser pocket, a bottle pocket,
// a shallow bin row for bits and screws, two flaps sticking out of the top edge, a ribbed ruler strip on the left,
// a long spudger channel and a bin on the right, a square screw-sorting grid, a ruler along the bottom and the seat where the phone lies.
// Local axes: x to the right, y toward the far edge, z up. Units match the phone (about 20 mm each).
export const MAT_W = 14, MAT_D = 9.2, MAT_TOP = 6.05;
export const SEAT = { x: -1.3, y: -1.15 };   // centre of the phone seat

const TOP_H = 0.16;       // how far the rim and the walls rise above the work floor
const DEEP = -0.15;       // floor of the pockets

type P = () => THREE.Shape;
const rr = (cx: number, cy: number, w: number, h: number, r: number): P => () => {
  const s = new THREE.Shape(), x = cx - w / 2, y = cy - h / 2, k = Math.max(0.001, Math.min(r, w / 2 - 0.001, h / 2 - 0.001));
  s.moveTo(x + k, y); s.lineTo(x + w - k, y); s.absarc(x + w - k, y + k, k, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - k); s.absarc(x + w - k, y + h - k, k, 0, Math.PI / 2, false);
  s.lineTo(x + k, y + h); s.absarc(x + k, y + h - k, k, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + k); s.absarc(x + k, y + k, k, Math.PI, Math.PI * 1.5, false);
  return s;
};
const circ = (cx: number, cy: number, r: number): P => () => { const s = new THREE.Shape(); s.absarc(cx, cy, r, 0, Math.PI * 2, false); return s; };

export function buildMat() {
  const mats: THREE.Material[] = [];
  const std = (color: string, roughness = 0.62, metalness = 0) => { const m = new THREE.MeshStandardMaterial({ color, roughness, metalness }); mats.push(m); return m; };
  const TOP = std('#1b1c1f'), SIDE = std('#0d0e10'), FLOOR = std('#26282c'), GRID = std('#23435a'), RIDGE = std('#34363c');
  const BLACK = std('#202428', 0.5), WHITE = std('#eef2f5', 0.5), STEEL = std('#c9d1d8', 0.35, 0.25), TUB = std('#3d7fc7', 0.5), DARK = std('#3a4047', 0.5), PASTE = std('#dfe8f2', 0.6);
  // the brand blue, used sparingly: accents glow a little so they stay blue under the studio lights
  const BLUE = std('#1b8fd1', 0.4), SKY = std('#8ecdf7', 0.45), GLOW = std('#2ba3e6', 0.35);
  GLOW.emissive.set('#1b8fd1'); GLOW.emissiveIntensity = 0.55;
  const g = new THREE.Group();
  const add = (o: THREE.Object3D) => { o.traverse(n => { n.renderOrder = -3; }); g.add(o); return o; };

  const ext = (outline: P, holes: P[], depth: number, z0: number, mt: THREE.Material[], bevel = 0.02) => {
    const s = outline(); for (const h of holes) s.holes.push(h());
    const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 });
    geo.translate(0, 0, z0); return new THREE.Mesh(geo, mt);
  };
  const flat = (shape: P, z: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.ShapeGeometry(shape(), 10), m); o.position.z = z; return o; };
  const boxes = (list: number[][], m: THREE.Material) => {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, list.length);
    const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
    list.forEach(([x, y, z, w, h, d], i) => { mx.compose(p.set(x, y, z + d / 2), q, s.set(w, h, d)); mesh.setMatrixAt(i, mx); });
    mesh.instanceMatrix.needsUpdate = true; mesh.frustumCulled = false; return mesh;
  };
  const cylZ = (r: number, h: number, x: number, y: number, z: number, m: THREE.Material, seg = 28) => {
    const geo = new THREE.CylinderGeometry(r, r, h, seg); geo.rotateX(Math.PI / 2); const o = new THREE.Mesh(geo, m); o.position.set(x, y, z + h / 2); return o;
  };
  const cylX = (r: number, len: number, x: number, y: number, z: number, m: THREE.Material) => {
    const geo = new THREE.CylinderGeometry(r, r, len, 14); geo.rotateZ(Math.PI / 2); const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o;
  };
  const cube = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z + d / 2); return o; };

  // ---------------------------------------------------------------- layout
  const body = rr(0, 0, MAT_W, MAT_D, 0.5);
  // pockets that go all the way down to the deep floor
  const pockets: P[] = [
    rr(-4.06, 3.25, 4.68, 1.9, 0.22),                       // long compartment: screwdrivers, glue
    circ(-0.95, 3.66, 0.6),                                  // paste pot
    rr(1.54, 3.65, 1.3, 1.3, 0.3),                           // round-holed pocket
    rr(3.3, 3.7, 2.05, 1.25, 0.2),                           // magnetiser
    rr(4.95, 3.65, 1.05, 1.45, 0.35),                        // bottle
    rr(6.1, 3.95, 1.0, 1.0, 0.2),                            // small square
    rr(-0.375, 2.6, 2.55, 0.7, 0.2), rr(2.55, 2.6, 2.9, 0.7, 0.2), rr(4.85, 2.6, 1.3, 0.7, 0.2),   // bit and screw bins
    rr(6.25, 0.15, 0.8, 5.6, 0.2),                           // spudger channel
    rr(6.27, -3.5, 0.95, 1.3, 0.2),                          // bin
    rr(-6.7, -0.25, 0.4, 7.9, 0.15),                         // ribbed ruler strip
  ];
  const field = rr(-0.3, -1.175, 11.6, 6.25, 0.3);           // the work floor, one step below the rim
  const holes: P[] = [];
  for (let i = 0; i < 15; i++) holes.push(circ(-6.05 + i * 0.31, 4.42, 0.085));   // screwdriver holes along the top wall

  add(ext(body, pockets, 0.3, -0.32, [TOP, SIDE], 0.02));                                   // base sheet
  add(ext(body, [field, ...pockets, ...holes], TOP_H, 0, [RIDGE, TOP], 0.025));            // raised rim, tray and walls
  for (const p of pockets) add(flat(p, DEEP, FLOOR));

  add(ext(rr(0, 0, MAT_W - 0.1, MAT_D - 0.1, 0.45), [rr(0, 0, MAT_W - 0.22, MAT_D - 0.22, 0.39)], 0.015, TOP_H + 0.022, [GLOW, BLUE], 0));

  // the two flaps that stand out of the top edge
  for (const cx of [-1.0, 1.55]) {
    add(ext(rr(cx, 5.3, 1.38, 1.5, 0.28), [rr(cx, 5.3, 0.9, 1.0, 0.18)], 0.49, -0.32, [RIDGE, TOP], 0.02));
    add(flat(rr(cx, 5.3, 0.9, 1.0, 0.18), -0.02, FLOOR));
  }

  // seat for the phone: a thin ridge around the shallow rectangle in the middle of the work floor
  add(ext(rr(SEAT.x, SEAT.y, 6.6, 4.3, 0.22), [rr(SEAT.x, SEAT.y, 6.46, 4.16, 0.16)], 0.07, 0, [GLOW, BLUE], 0.01));

  // screw-sorting grid: raised lines make every square look sunk in
  const gx0 = 2.9, gy0 = -2.6, pitch = 0.19, cols = 11, rows = 22, gw = cols * pitch, gh = rows * pitch;
  const lat: number[][] = [];
  for (let i = 0; i <= cols; i++) lat.push([gx0 + i * pitch, gy0 + gh / 2, 0, 0.04, gh + 0.04, 0.07]);
  for (let j = 0; j <= rows; j++) lat.push([gx0 + gw / 2, gy0 + j * pitch, 0, gw + 0.04, 0.04, 0.07]);
  add(flat(rr(gx0 + gw / 2, gy0 + gh / 2, gw, gh, 0.02), 0.004, GRID));
  add(boxes(lat, RIDGE));

  // ribs of the ruler strip, ridges at the top of the spudger channel, and the ruler ticks along the bottom edge
  const ribs: number[][] = []; for (let i = 0; i < 37; i++) ribs.push([-6.7, -4.05 + i * 0.205, DEEP, 0.4, 0.07, 0.24]);
  add(boxes(ribs, RIDGE));
  const grooves: number[][] = []; for (let i = 0; i < 6; i++) grooves.push([6.25, 2.42 + i * 0.1, DEEP, 0.8, 0.045, 0.13]);
  add(boxes(grooves, RIDGE));
  const ticks: number[][] = []; for (let i = 0; i < 46; i++) { const long = i % 5 === 0; ticks.push([-5.6 + i * 0.22, long ? -4.42 : -4.45, 0.185, 0.03, long ? 0.22 : 0.13, 0.025]); }
  add(boxes(ticks, BLUE));

  // ---------------------------------------------------------------- the things that sit in the pockets
  add(cylZ(0.47, 0.34, -0.95, 3.66, DEEP, TUB)); add(cylZ(0.4, 0.06, -0.95, 3.66, DEEP + 0.34, PASTE));              // paste pot
  add(cylZ(0.46, 0.3, 1.54, 3.65, DEEP, BLACK)); add(cylZ(0.22, 0.04, 1.54, 3.65, DEEP + 0.3, SKY));              // magnet ring
  add(cube(1.5, 0.9, 0.34, 3.2, 3.7, DEEP, BLUE)); add(cube(0.4, 0.4, 0.04, 3.55, 3.7, DEEP + 0.34, BLACK));    // magnetiser
  add(cylZ(0.3, 0.55, 4.95, 3.6, DEEP, SKY)); add(cylZ(0.13, 0.34, 4.95, 3.6, DEEP + 0.55, BLACK));             // bottle
  add(cube(0.46, 0.34, 0.1, 6.1, 3.95, DEEP, STEEL));                                                              // small part
  add(cylX(0.17, 1.9, -3.2, 3.55, DEEP + 0.17, BLUE)); add(cylX(0.18, 0.5, -2.1, 3.55, DEEP + 0.18, BLACK));      // screwdriver handle
  add(cylX(0.045, 1.5, -4.9, 3.55, DEEP + 0.1, STEEL)); add(cube(0.3, 0.14, 0.04, -5.8, 3.55, DEEP, STEEL));      // shaft and blade
  add(cube(2.0, 0.45, 0.16, -4.3, 2.8, DEEP, WHITE));                                                              // glue tube
  for (let i = 0; i < 4; i++) add(cylX(0.03, 0.9, -0.9 + i * 0.01, 2.43 + i * 0.12, DEEP + 0.05, STEEL));          // bits
  for (let i = 0; i < 7; i++) add(cylZ(0.05, 0.05, 1.9 + (i % 4) * 0.28 + (i > 3 ? 0.14 : 0), 2.5 + (i % 2) * 0.2, DEEP, BLACK, 10));   // screws
  add(cube(0.12, 4.4, 0.05, 6.25, -0.15, DEEP, STEEL)); add(cube(0.34, 0.8, 0.05, 6.25, 2.15, DEEP, STEEL));      // spudger

  return { group: g, mats };
}
