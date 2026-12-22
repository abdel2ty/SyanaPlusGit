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
  const TOP = std('#1a75aa', 0.85), SIDE = std('#145a82', 0.85), FLOOR = std('#156391', 0.9), GRID = std('#155f88', 0.9), RIDGE = std('#2183b9', 0.8);
  const BLACK = std('#1c1f23', 0.45), WHITE = std('#eef1f3', 0.4), STEEL = std('#cfd5da', 0.28, 0.9), YELLOW = std('#e8b92e', 0.45);
  const RED = std('#b4352f', 0.35), BLUE = std('#2452a8', 0.35), AMBER = std('#b9731f', 0.2, 0.1), GRIP = std('#2f4a44', 0.55), BODY = std('#14171b', 0.22, 0.4);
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

  // the two flaps that stand out of the top edge
  for (const cx of [-1.0, 1.55]) {
    add(ext(rr(cx, 5.3, 1.38, 1.5, 0.28), [rr(cx, 5.3, 0.9, 1.0, 0.18)], 0.49, -0.32, [RIDGE, TOP], 0.02));
    add(flat(rr(cx, 5.3, 0.9, 1.0, 0.18), -0.02, FLOOR));
  }

  // seat for the phone: a thin ridge around the shallow rectangle in the middle of the work floor
  add(ext(rr(SEAT.x, SEAT.y, 6.6, 4.3, 0.22), [rr(SEAT.x, SEAT.y, 6.46, 4.16, 0.16)], 0.04, 0, [RIDGE, TOP], 0.01));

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
  add(boxes(ticks, WHITE));

  // ---------------------------------------------------------------- the things that sit in the pockets
  const label = (w: number, h: number, x: number, y: number, z: number, text: string, bg: string, fg: string) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
    const k = c.getContext('2d')!; k.fillStyle = bg; k.fillRect(0, 0, c.width, c.height); k.fillStyle = fg;
    k.font = `700 ${c.height * 0.55}px sans-serif`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, c.width / 2, c.height / 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }); mats.push(m);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); return o;
  };
  const ring = (R: number, r: number, x: number, y: number, z: number, m: THREE.Material) => { const o = new THREE.Mesh(new THREE.TorusGeometry(R, r, 12, 32), m); o.position.set(x, y, z); return o; };

  // paste pot, roll of solder wick, yellow magnetiser, amber flux bottle, spare connector
  add(cylZ(0.47, 0.5, -0.95, 3.66, DEEP, WHITE)); add(cylZ(0.48, 0.24, -0.95, 3.66, DEEP + 0.12, BLUE)); add(cylZ(0.4, 0.05, -0.95, 3.66, DEEP + 0.5, STEEL));
  add(cylZ(0.46, 0.22, 1.54, 3.65, DEEP, BLACK)); add(ring(0.27, 0.11, 1.54, 3.65, DEEP + 0.26, BLACK)); add(cylZ(0.14, 0.34, 1.54, 3.65, DEEP, STEEL));
  add(cube(1.5, 0.9, 0.3, 3.3, 3.7, DEEP, YELLOW)); for (const dx of [-0.55, 0.55]) add(cube(0.4, 0.9, 0.24, 3.3 + dx, 3.7, DEEP + 0.3, YELLOW)); add(cube(0.55, 0.55, 0.02, 3.3, 3.7, DEEP + 0.3, BLACK));
  add(cylZ(0.34, 0.6, 4.95, 3.6, DEEP, AMBER)); add(cylZ(0.355, 0.22, 4.95, 3.6, DEEP + 0.14, YELLOW)); add(cylZ(0.16, 0.34, 4.95, 3.6, DEEP + 0.6, BLACK));
  add(cube(0.5, 0.38, 0.14, 6.1, 3.95, DEEP, STEEL)); add(cube(0.3, 0.16, 0.02, 6.1, 3.95, DEEP + 0.14, BLACK));
  // metal opener with a yellow and black handle, and a glue tube with its label
  add(cylX(0.15, 1.9, -4.0, 3.55, DEEP + 0.15, YELLOW)); for (let i = 0; i < 5; i++) add(cylX(0.158, 0.09, -4.5 + i * 0.25, 3.55, DEEP + 0.15, BLACK));
  for (const d of [-1, 1]) { add(cylX(0.05, 0.75, -4.0 + d * 1.3, 3.55, DEEP + 0.12, STEEL)); add(cube(0.34, 0.2, 0.04, -4.0 + d * 1.78, 3.55, DEEP + 0.1, STEEL)); }
  add(cylX(0.26, 1.75, -4.25, 2.8, DEEP + 0.14, WHITE)).scale.z = 0.6; add(cube(0.14, 0.56, 0.06, -5.2, 2.8, DEEP, WHITE)); add(cylX(0.11, 0.34, -3.2, 2.8, DEEP + 0.14, RED));
  add(label(1.45, 0.36, -4.25, 2.8, DEEP + 0.31, 'GLUE  110 ml', '#f4f5f6', '#1c1f23'));
  // loose bits and screws
  for (let i = 0; i < 4; i++) { add(cylX(0.045, 0.7, -0.9 + i * 0.05, 2.4 + i * 0.13, DEEP + 0.05, STEEL)); add(cylX(0.052, 0.2, -0.75 + i * 0.05, 2.4 + i * 0.13, DEEP + 0.05, BLACK)); }
  for (let i = 0; i < 9; i++) add(cylZ(0.055, 0.07, 1.75 + (i % 5) * 0.29 + (i > 4 ? 0.13 : 0), 2.46 + (i % 3) * 0.13, DEEP, i % 3 ? BLACK : STEEL, 10));
  // screwdrivers standing in the holes of the top wall
  [RED, BLACK, BLUE, BLACK].forEach((m, i) => { const x = -6.05 + i * 0.62, y = 4.42;
    add(cylZ(0.045, 0.35, x, y, TOP_H, STEEL, 12)); add(cylZ(0.15, 0.85, x, y, TOP_H + 0.35, m)); add(cylZ(0.157, 0.1, x, y, TOP_H + 0.55, STEEL)); add(cylZ(0.11, 0.18, x, y, TOP_H + 1.2, m)); });
  // steel spudger in the long channel
  add(cylZ(0.001, 0.001, 0, 0, DEEP, STEEL)); add(cube(0.12, 3.6, 0.08, 6.25, -0.15, DEEP, STEEL)); add(cube(0.3, 0.75, 0.05, 6.25, 1.95, DEEP, STEEL)); add(cube(0.24, 0.6, 0.05, 6.25, -2.2, DEEP, STEEL));
  // soldering iron resting on the work floor, with its cable
  const iron = (r: number, len: number, y: number, m: THREE.Material, r2 = r) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, len, 20), m); o.position.set(-5.35, y, 0.24); return add(o); };
  iron(0.22, 1.7, -2.45, GRIP); iron(0.24, 0.3, -1.45, BLACK); iron(0.09, 1.4, -0.6, STEEL); iron(0.09, 0.35, 0.27, STEEL, 0.015); iron(0.11, 0.35, -3.47, BLACK);
  const cable = new THREE.CatmullRomCurve3([[-5.35, -3.6, 0.24], [-5.4, -4.1, 0.24], [-6.1, -4.5, 0.26], [-7.3, -4.7, 0.1]].map(p => new THREE.Vector3(p[0], p[1], p[2])));
  add(new THREE.Mesh(new THREE.TubeGeometry(cable, 30, 0.07, 10), BLACK));
  // the open phone on the seat: a dark chassis under the drawing
  add(ext(rr(SEAT.x, SEAT.y, 5.9, 2.95, 0.42), [], 0.02, 0.004, [BODY, BODY], 0.006));

  // soft shadows give every tool its weight
  g.traverse(o => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  return { group: g, mats };
}
