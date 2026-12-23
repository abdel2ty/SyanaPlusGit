import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { PARTS, W, H, Lines, SOLIDS, rrectPts, type PartDef, type Solid } from './model';
import { addDetail } from './detail';
import { PARTS as ALL } from './model';
ALL.forEach(addDetail);
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildMat, SEAT, MAT_W, MAT_D, MAT_TOP } from './matModel';

export const BG_LIGHT = '#ffffff', BG_DEEP = '#000000', FIRST_EXPLODE = 0.55;
const C_LIGHT = new THREE.Color(BG_LIGHT), C_DEEP = new THREE.Color(BG_DEEP);
// z of every layer when the phone is closed, and when it is fully pulled apart.
const ASM = [0.15, 0.04, -0.03, -0.17, -0.15];
const EXP = [2.7, 1.35, 0, -1.35, -2.7];
const LYING = 0.72;   // the phone is drawn smaller while it lies in the mat seat, and grows to full size as it stands up
const MAT_CY = (MAT_TOP - MAT_D / 2) / 2;   // the mat plus its flaps is not centred on the body: aim the camera at the middle of both

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smooth = (t: number) => t * t * (3 - 2 * t);
const angLerp = (a: number, b: number, t: number) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };

export function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

function rrShape(w: number, h: number, r: number) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

interface PartRT { def: PartDef; layer: THREE.Group; main?: LineMaterial; faint?: LineMaterial; fills: THREE.Mesh[]; k: number }
interface Pose { tx: number; ty: number; tz: number; az: number; el: number; dist: number }
export interface SceneOpts { mode: 'mat' | 'stand'; reduced?: boolean; onSelect?: (id: string | null) => void; onFrame?: () => void; onClosed?: () => void; onAuto?: (on: boolean) => void; onOpened?: () => void }

export class PhoneScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 300);
  private controls: OrbitControls | null = null;
  private target = new THREE.Vector3();
  private pivot = new THREE.Group();
  private spin = new THREE.Group();   // turns the phone to lie sideways in the seat, like the phone on the real mat
  private phone = new THREE.Group();
  private layers: THREE.Group[] = [];
  private parts = new Map<string, PartRT>();
  private occluders: THREE.Mesh[] = [];
  private lineMats: LineMaterial[] = [];
  private matG = new THREE.Group();
  private matMats: THREE.Material[] = [];
  private floorMat?: LineMaterial; private floor = new THREE.Group();
  private ringMat?: LineMaterial; private ring = new THREE.Group();
  private bg = new THREE.Color(BG_LIGHT);
  private fog: THREE.Fog;
  private ray = new THREE.Raycaster(); private ndc = new THREE.Vector2(); private tmp = new THREE.Vector3();
  private down: { x: number; y: number; t: number } | null = null;

  explode = 0; explodeTarget = 0; selected: string | null = null; alertId: string | null = null; private alertObjs: THREE.Object3D[] = []; private alertFills: THREE.MeshBasicMaterial[] = [];
  private layerOn = [true, true, true, true, true];
  private t = 0; private dir = 1; private time = 0; private opened = false; private closing = 0; private closedFired = false;
  private interacted = false; private tw: { from: Pose; to: Pose; t: number; dur: number } | null = null; private pendingFocus: string | null = null;
  private matDist = 20; private homeDist = 20; private firstExplode = FIRST_EXPLODE;
  private level = 0; private levelTarget = 0; private raf = 0; private last = 0; private running = false; private disposed = false;
  private w = 1; private h = 1;

  constructor(private canvas: HTMLCanvasElement, private opts: SceneOpts) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setClearColor(this.bg);
    this.scene.background = this.bg;
    this.fog = new THREE.Fog(this.bg, 20, 60); this.scene.fog = this.fog;
    this.scene.add(this.spin); this.spin.add(this.pivot); this.pivot.add(this.phone); this.phone.position.set(0, H / 2, 0);
    this.buildPhone(); this.buildMat(); this.buildFloor();
    if (opts.mode === 'stand') this.buildControls();
    this.resize();
    this.applyFrame(0);
  }

  // ---------------------------------------------------------------- building
  private lines(arr: number[], width: number, opacity: number, order = 2, depthTest = true) {
    const geo = new LineSegmentsGeometry(); geo.setPositions(arr);
    const mat = new LineMaterial({ color: 0xffffff, linewidth: width, transparent: true, opacity, depthTest, depthWrite: false, fog: true });
    mat.resolution.set(this.w, this.h); this.lineMats.push(mat);
    const ls = new LineSegments2(geo, mat); ls.frustumCulled = false; ls.renderOrder = order;
    return { ls, mat };
  }

  private buildPhone() {
    for (let i = 0; i < 5; i++) { const g = new THREE.Group(); this.layers.push(g); this.phone.add(g); }
    for (const def of PARTS) {
      const layer = this.layers[def.layer], rt: PartRT = { def, layer, fills: [], k: 0 };
      if (def.main.length) { const { ls, mat } = this.lines(def.main, 1.6, 0.92); layer.add(ls); rt.main = mat; }
      if (def.faint.length) { const { ls, mat } = this.lines(def.faint, 1, 0.32); layer.add(ls); rt.faint = mat; }
      for (const b of def.boxes) {
        // The same plane is the tap target and the glow behind a selected part.
        const m = new THREE.Mesh(new THREE.PlaneGeometry(b.s[0], b.s[1]),
          new THREE.MeshBasicMaterial({ color: 0x1f99d1, transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
        m.position.set(b.c[0], b.c[1], b.c[2]); m.renderOrder = 1; m.userData.part = def.id; layer.add(m); rt.fills.push(m);
      }
      this.parts.set(def.id, rt);
    }
    // Depth-only skins: while the phone is closed they hide the lines behind the glass and the back, like a real solid object.
    const skin = (layer: number, z: number) => {
      const m = new THREE.Mesh(new THREE.ShapeGeometry(rrShape(3.5, 7.3, 0.52), 8), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }));
      m.position.z = z; m.renderOrder = 0; m.userData.skin = true; this.layers[layer].add(m); this.occluders.push(m);
    };
    skin(0, -0.045); skin(4, -0.04);
  }

  private buildMat() {
    const { group, mats } = buildMat();
    this.matMats = mats; this.matG = group; group.rotation.x = -Math.PI / 2; this.scene.add(group);
    // soft light so the rim, the walls and the pockets of the mat read as real depth (the phone is lines and ignores it)
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8fa6b8, 1.5));
    const sun = new THREE.DirectionalLight(0xfff6ea, 1.9); sun.position.set(-5, 11, 5); this.scene.add(sun);
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; sun.shadow.radius = 3;
    sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;   // the mat never moves: bake its shadows once
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 35 }); sun.shadow.camera.updateProjectionMatrix();
    // a small studio reflection, so steel looks like steel and plastic catches the light
    const pmrem = new THREE.PMREMGenerator(this.renderer), env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; pmrem.dispose();
    this.scene.environment = env;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    // graphite repair mat instead of the bright one
    mats.forEach(m => { const c = (m as THREE.MeshStandardMaterial).color; if (!c) return; const k = { h: 0, s: 0, l: 0 }; c.getHSL(k); if (k.h > 0.5 && k.h < 0.68) c.setHSL(k.h, k.s * 0.18, k.l * 0.55); });
    mats.forEach(m => { const x = m as THREE.MeshStandardMaterial; x.envMap = env; x.envMapIntensity = x.metalness > 0.3 ? 0.9 : 0.18; });
    // A ring that pulses around the phone as a hint that it can be tapped.
    const r = new Lines(); r.circle(0, 0, 3.4, 0, 48);
    const rr = this.lines(r.a, 1.6, 0.7, 3); this.ringMat = rr.mat; this.ring.add(rr.ls);
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.2; this.scene.add(this.ring);
  }

  private buildFloor() {
    // A turntable scale on the floor under the standing phone, so rotation reads as a full 360.
    const l = new Lines();
    l.circle(0, 0, 3.6, 0, 72); l.circle(0, 0, 4.5, 0, 72);
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, r1 = 4.5, r2 = i % 6 === 0 ? 5.0 : 4.75; l.seg([Math.cos(a) * r1, Math.sin(a) * r1, 0], [Math.cos(a) * r2, Math.sin(a) * r2, 0]); }
    const { ls, mat } = this.lines(l.a, 1.1, 0, 0); this.floorMat = mat; this.floor.add(ls);
    this.floor.rotation.x = -Math.PI / 2; this.floor.position.y = 0.01; this.floor.visible = false; this.scene.add(this.floor);
  }

  private buildControls() {
    const c = new OrbitControls(this.camera, this.canvas);
    c.enableDamping = true; c.dampingFactor = 0.09; c.enablePan = true; c.screenSpacePanning = true;
    c.minDistance = 3.2; c.maxDistance = 48; c.rotateSpeed = 0.9; c.zoomSpeed = 0.8; c.panSpeed = 0.7;
    c.autoRotateSpeed = 1.6; c.enabled = false; this.controls = c; this.target = c.target;
    c.addEventListener('start', () => { this.interacted = true; this.tw = null; this.pendingFocus = null; c.autoRotate = false; this.opts.onAuto?.(false); });
    this.canvas.addEventListener('pointerdown', this.pd); this.canvas.addEventListener('pointerup', this.pu);
  }

  // ---------------------------------------------------------------- input
  private pd = (e: PointerEvent) => { this.down = { x: e.clientX, y: e.clientY, t: performance.now() }; };
  private pu = (e: PointerEvent) => {
    const d = this.down; this.down = null;
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6 && performance.now() - d.t < 500) this.opts.onSelect?.(this.pick(e.clientX, e.clientY));
  };
  private pick(x: number, y: number) {
    const r = this.canvas.getBoundingClientRect();
    this.ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); this.ray.setFromCamera(this.ndc, this.camera);
    const objs: THREE.Object3D[] = [];
    this.parts.forEach(p => { if (this.layerOn[p.def.layer]) objs.push(...p.fills); });
    if (this.skinsOn()) objs.push(...this.occluders);
    this.scene.updateMatrixWorld(true);
    const hit = this.ray.intersectObjects(objs, false)[0];
    return hit && hit.object.userData.part ? (hit.object.userData.part as string) : null;
  }
  private skinsOn() { return this.explode < 0.04; }

  // ---------------------------------------------------------------- public api
  start() { if (this.running || this.disposed) return; this.running = true; this.last = 0; this.raf = requestAnimationFrame(this.frame); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }
  setLevel(l: number) { this.levelTarget = l; }
  setExplode(v: number) { v = clamp01(v); if (this.opts.mode === 'stand' && !this.opened) this.firstExplode = v; else this.explodeTarget = v; }
  setLayer(i: number, on: boolean) { this.layerOn[i] = on; this.layers[i].visible = on; if (!on && this.selected && this.parts.get(this.selected)?.def.layer === i) this.select(null); }
  setAuto(on: boolean) { if (this.controls) { this.controls.autoRotate = on && !this.opts.reduced; if (on) this.interacted = false; } }
  // The faulty part is tinted like red glass (see-through), with its own details redrawn in red on top. It ignores depth,
  // so it shows through the glass while the phone is still closed (including on the home card).
  setAlert(id: string | null) {
    this.alertObjs.forEach((o: any) => { o.parent?.remove(o); o.geometry.dispose(); const i = this.lineMats.indexOf(o.material); if (i >= 0) this.lineMats.splice(i, 1); o.material.dispose(); });
    this.alertObjs = []; this.alertFills = []; this.alertId = id;
    const p = id ? this.parts.get(id) : null, solid = id ? SOLIDS[id] : null; if (!p || !solid) return;
    const add = (geo: THREE.BufferGeometry, color: number, z: number, order: number, opacity: number) => {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthTest: false, depthWrite: false, fog: false });
      const m = new THREE.Mesh(geo, mat); m.position.z = z; m.renderOrder = order; m.frustumCulled = false; p.layer.add(m); this.alertObjs.push(m); this.alertFills.push(mat); m.userData.base = opacity;
    };
    // one very faint face and no side walls, so the fault reads as part of the drawing
    for (const { shape } of this.solidShapes(solid)) add(new THREE.ShapeGeometry(shape, 24), 0xff3b30, solid.z1, 4.2, 0.1);
    const { ls, mat } = this.lines(p.def.main, 1.5, 0.95, 5, false); mat.fog = false; mat.color.set(0xff3b30); ls.userData.follow = p.main; p.layer.add(ls); this.alertObjs.push(ls);
  }
  private solidShapes(s: Solid) {
    const wall = (pts: number[][]) => {
      const v: number[] = [];
      pts.forEach(([x, y], i) => { const [u, w] = pts[(i + 1) % pts.length]; v.push(x, y, s.z0, u, w, s.z0, u, w, s.z1, x, y, s.z0, u, w, s.z1, x, y, s.z1); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g;
    };
    const shapeOf = (pts: number[][]) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    if (s.ring) {
      const [x, y, r0, r1] = s.ring, circle = (r: number) => Array.from({ length: 48 }, (_, i) => [x + Math.cos(i / 48 * Math.PI * 2) * r, y + Math.sin(i / 48 * Math.PI * 2) * r]);
      const shape = shapeOf(circle(r1)); shape.holes.push(new THREE.Path(circle(r0).map(([u, w]) => new THREE.Vector2(u, w))));
      return [{ shape, walls: [wall(circle(r1)), wall(circle(r0))] }];
    }
    const outlines: number[][][] = s.poly ? [s.poly] : s.r!.map(([x, y, w, h, r]) => rrectPts(x, y, w, h, r, 0).map(q => [q[0], q[1]]));
    return outlines.map(pts => ({ shape: shapeOf(pts), walls: [wall(pts)] }));
  }
  select(id: string | null) {
    const prev = this.selected; this.selected = id;
    if (id) { this.pendingFocus = id; this.interacted = false; } else { this.pendingFocus = null; if (prev && this.opened && !this.closing) this.goHome(0.7); }
  }
  goHome(dur = 0.8) { if (!this.controls) return; this.tw = { from: this.getPose(), to: this.homePose(), t: 0, dur: this.opts.reduced ? 0.01 : dur }; }
  close() {
    if (this.closing || !this.controls) { this.opts.onClosed?.(); return; }
    this.closing = 1; this.explodeTarget = 0; this.selected = null; this.pendingFocus = null; this.controls.autoRotate = false; this.controls.enabled = false;
    this.goHome(0.6);
  }
  /** Where the dot of a part sits on screen, in px inside the canvas. */
  project(id: string, out: { x: number; y: number; show: boolean }) {
    const p = this.parts.get(id); if (!p) { out.show = false; return; }
    this.tmp.set(p.def.anchor[0], p.def.anchor[1], p.def.anchor[2]); p.layer.localToWorld(this.tmp);
    let show = this.layerOn[p.def.layer] && this.t >= 1 && this.closing < 2;
    if (show && this.skinsOn()) { const front = this.phone.worldToLocal(this.camera.position.clone()).z > 0; show = front ? p.def.layer === 0 : p.def.layer >= 3; }
    this.tmp.project(this.camera);
    out.x = (this.tmp.x * 0.5 + 0.5) * this.w; out.y = (-this.tmp.y * 0.5 + 0.5) * this.h; out.show = show && this.tmp.z < 1;
  }
  resize() {
    const w = Math.max(1, this.canvas.clientWidth), h = Math.max(1, this.canvas.clientHeight);
    this.w = w; this.h = h; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.lineMats.forEach(m => m.resolution.set(w, h));
    const th = Math.tan((this.camera.fov * Math.PI) / 360), fit = (ew: number, eh: number) => Math.max(eh / 2 / th, ew / 2 / (th * this.camera.aspect));
    if (this.opts.mode === 'mat') this.matDist = fit(MAT_W + 0.8, MAT_TOP + MAT_D / 2 + 0.7); else { this.matDist = fit(7.4, 9.5); this.homeDist = fit(6.2, 11.2); }
    if (this.controls && this.opened && !this.interacted && !this.tw && !this.selected) this.setPose(this.homePose());
  }
  dispose() {
    this.disposed = true; this.stop();
    this.canvas.removeEventListener('pointerdown', this.pd); this.canvas.removeEventListener('pointerup', this.pu);
    this.controls?.dispose();
    this.scene.traverse((o: any) => { o.geometry?.dispose?.(); const m = o.material; if (Array.isArray(m)) m.forEach(x => x.dispose()); else m?.dispose?.(); });
    this.renderer.dispose(); if (!this.canvas.isConnected) this.renderer.forceContextLoss();
  }

  // ---------------------------------------------------------------- camera
  private homePose(): Pose { return { tx: 0, ty: H / 2, tz: 0, az: 0.49, el: 0.24, dist: this.homeDist }; }
  private matPose(sway = 0): Pose { return this.opts.mode === 'mat' ? { tx: 0, ty: 0, tz: -MAT_CY, az: sway, el: 1.0, dist: this.matDist } : { tx: SEAT.x, ty: 0, tz: -SEAT.y, az: sway, el: 1.0, dist: this.matDist }; }
  private setPose(p: Pose) {
    const ce = Math.cos(p.el);
    this.camera.position.set(p.tx + Math.sin(p.az) * ce * p.dist, p.ty + Math.sin(p.el) * p.dist, p.tz + Math.cos(p.az) * ce * p.dist);
    this.target.set(p.tx, p.ty, p.tz); this.camera.lookAt(this.target);
  }
  private getPose(): Pose {
    const o = this.tmp.copy(this.camera.position).sub(this.target), d = o.length() || 1;
    return { tx: this.target.x, ty: this.target.y, tz: this.target.z, az: Math.atan2(o.x, o.z), el: Math.asin(Math.max(-1, Math.min(1, o.y / d))), dist: d };
  }
  private blend(a: Pose, b: Pose, t: number): Pose {
    return { tx: lerp(a.tx, b.tx, t), ty: lerp(a.ty, b.ty, t), tz: lerp(a.tz, b.tz, t), az: angLerp(a.az, b.az, t), el: lerp(a.el, b.el, t), dist: lerp(a.dist, b.dist, t) };
  }

  // ---------------------------------------------------------------- loop
  private frame = (now: number) => {
    if (!this.running || this.disposed) return;
    this.raf = requestAnimationFrame(this.frame);
    if (this.last && document.documentElement.classList.contains('touring')) return;
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0.016; this.last = now;
    this.applyFrame(dt); this.renderer.render(this.scene, this.camera); this.opts.onFrame?.();
  };

  private applyFrame(dt: number) {
    this.time += dt;
    const reduced = !!this.opts.reduced, stand = this.opts.mode === 'stand';

    // --- stand-up progress (0 = lying on the mat, 1 = standing and free to orbit)
    if (stand) {
      const dur = reduced ? 0.05 : 2.0;
      this.t = clamp01(this.t + (this.dir * dt) / dur);
      if (this.dir > 0 && this.t >= 1 && !this.opened) { this.opened = true; this.interacted = false; if (this.controls) { this.setPose(this.homePose()); this.controls.enabled = true; this.controls.autoRotate = !reduced; this.opts.onAuto?.(!reduced); } this.explodeTarget = this.firstExplode; this.opts.onOpened?.(); }
      if (this.dir < 0 && this.t <= 0 && !this.closedFired) { this.closedFired = true; this.opts.onClosed?.(); }
    }
    const t = this.t, e1 = ease(clamp01((t - 0.08) / 0.62)), em = clamp01((t - 0.45) / 0.35), eb = ease(clamp01((t - 0.25) / 0.6)), ef = clamp01((t - 0.7) / 0.3);
    const sc = lerp(LYING, 1, e1), lift = 0.24;
    this.pivot.scale.setScalar(sc);
    this.pivot.rotation.x = lerp(-Math.PI / 2, 0, e1);
    this.pivot.position.z = lerp((H / 2) * sc, 0, e1);
    const hover = !stand && !reduced ? (Math.sin(this.time * 2) * 0.5 + 0.5) * 0.07 : 0;
    this.pivot.position.y = lerp(lift + hover, 0, e1);
    this.spin.rotation.y = lerp(Math.PI / 2, 0, e1);
    this.spin.position.set(lerp(SEAT.x, 0, e1), 0, lerp(-SEAT.y, 0, e1));

    // --- the mat sinks away, the floor scale fades in, the background deepens
    this.matG.visible = em < 0.999; this.matG.position.y = -em * 2; this.matMats.forEach(m => { m.transparent = em > 0.001; m.opacity = 1 - em; });
    this.floor.visible = ef > 0.01; if (this.floorMat) this.floorMat.opacity = ef * (0.55 + this.level * 0.45); this.floor.scale.setScalar(1 + this.level * 0.05);
    this.bg.copy(C_LIGHT).lerp(C_DEEP, eb); this.renderer.setClearColor(this.bg); this.fog.color.copy(this.bg);
    if (this.ringMat) { const k = (this.time % 2.2) / 2.2, s = 1 + k * 0.55; this.ring.visible = false; this.ring.scale.set(s * 0.8, s * 0.8, 1); this.ringMat.opacity = (1 - k) * 0.65; this.ring.position.x = this.spin.position.x; this.ring.position.z = this.spin.position.z; }

    this.level += (this.levelTarget - this.level) * (1 - Math.exp(-dt * 18));
    // --- explode
    this.explode += (this.explodeTarget - this.explode) * (1 - Math.exp(-dt * 6));
    if (Math.abs(this.explode - this.explodeTarget) < 0.0005) this.explode = this.explodeTarget;
    const ex = smooth(this.explode);
    this.layers.forEach((g, i) => { g.position.z = lerp(ASM[i], EXP[i], ex); });
    const skins = this.skinsOn(); this.occluders.forEach(o => (o.visible = skins));

    // --- selection glow
    this.parts.forEach(p => {
      const on = this.selected === p.def.id, dim = !!this.selected && !on;
      p.k += ((on ? 1 : 0) - p.k) * (1 - Math.exp(-dt * 10));
      if (p.main) { p.main.linewidth = (stand ? 1.5 : 1.25) + 1.7 * p.k + this.level * 0.9; p.main.opacity = (dim ? 0.32 : 0.92) + (1 - (dim ? 0.32 : 0.92)) * p.k; }
      if (p.faint) p.faint.opacity = (dim ? 0.1 : 0.32) + 0.4 * p.k;
      p.fills.forEach(f => ((f.material as THREE.MeshBasicMaterial).opacity = (p.def.id === this.alertId ? 0 : p.k) * 0.65));
      if (p.def.id !== this.alertId) p.main?.color.set(0xffffff).lerp(new THREE.Color(0xffffff), p.k);
    });
    const pulse = this.opts.reduced ? 1 : 1 + 0.25 * Math.sin(this.time * 3);
    this.alertObjs.forEach((o: any) => { if (o.userData.base) o.material.opacity = o.userData.base * pulse; else if (o.userData.follow) o.material.linewidth = o.userData.follow.linewidth; });   // same stroke as the drawing

    // --- camera
    if (!stand) { this.setPose(this.matPose(reduced ? 0 : Math.sin(this.time * 0.45) * 0.09)); }
    else if (!this.opened || (this.closing === 2)) { const ec = ease(clamp01(t / 0.85)); this.setPose(this.blend(this.matPose(), this.homePose(), ec)); }
    else if (this.controls) {
      if (this.pendingFocus && !this.tw && Math.abs(this.explode - this.explodeTarget) < 0.03) {
        const p = this.parts.get(this.pendingFocus); this.pendingFocus = null;
        if (p) {
          this.tmp.set(p.def.anchor[0], p.def.anchor[1], p.def.anchor[2]); p.layer.localToWorld(this.tmp);
          const ax = this.tmp.x, ay = this.tmp.y, az = this.tmp.z;
          const size = Math.max(...p.def.boxes.map(b => Math.max(b.s[0], b.s[1])));
          const from = this.getPose(); this.tw = { from, to: { ...from, tx: ax, ty: ay, tz: az, dist: Math.min(this.homeDist, Math.max(5.5, size * 2.6)) }, t: 0, dur: reduced ? 0.01 : 0.8 };
        }
      }
      if (this.tw) {
        this.tw.t = Math.min(1, this.tw.t + dt / this.tw.dur); this.setPose(this.blend(this.tw.from, this.tw.to, ease(this.tw.t)));
        if (this.tw.t >= 1) this.tw = null;
      }
      if (this.closing === 1 && !this.tw && this.explode < 0.04) { this.closing = 2; this.dir = -1; }
      // keep the phone in view when panning
      this.target.x = Math.max(-7, Math.min(7, this.target.x)); this.target.z = Math.max(-7, Math.min(7, this.target.z)); this.target.y = Math.max(-1, Math.min(11, this.target.y));
      this.controls.update();
    }
    // depth cue: far lines fade a little toward the background
    const d = this.camera.position.distanceTo(this.tmp.set(0, H / 2, 0)); this.fog.near = d * 0.85; this.fog.far = d * 2.8;
  }
}
