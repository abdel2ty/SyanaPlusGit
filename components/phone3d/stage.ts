// The 3D stage: renderer, studio lighting, drag-to-turn, and the turn that locks the phone front-on.
// Once the phone is locked, the site is shown by a DOM overlay (an iframe) that sits exactly over the 3D screen:
// stage.screenRect() returns where that screen is on the page, in css pixels.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildPhone, BODY, SCREEN, CSS } from './iphone';

export interface Rect { left: number; top: number; width: number; height: number; k: number }
export interface StageCb { onLocked: (r: Rect) => void; onRect: (r: Rect) => void }
export interface Stage { enter: () => void; leave: () => void; screenRect: () => Rect; setNow: (time: string, date: string) => void; dispose: () => void; readonly locked: boolean }

const BTN = { x: 430, y: 1640, w: 620, h: 136 };           // the "enter" button, in screen-canvas pixels (860 x 1864)
const CW = 860, CH = 1864;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function loadImg(src: string) { return new Promise<HTMLImageElement | null>(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }

export async function createStage(host: HTMLElement, cb: StageCb): Promise<Stage> {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { await Promise.all([document.fonts.load('600 100px Alexandria'), document.fonts.load('700 40px Cairo')]); } catch {}
  const [logoImg, logoTex] = await Promise.all([loadImg('/logo-light.png'), new Promise<THREE.Texture | null>(res => new THREE.TextureLoader().load('/logo-light.png', t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res(t); }, undefined, () => res(null)))]);

  const lockLogo = await loadImg('/logo-light.png');

  // --- the picture on the screen (lock screen), drawn on a canvas ---------------------------------------------------------------
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
  const ctx = cv.getContext('2d')!;
  let clock = { t: '', d: '' }, hoverBtn = false;
  // the site's own near-white, with the brand plus as two large soft shapes leaning like the logo
  const wallpaper = (c: CanvasRenderingContext2D) => {
    c.fillStyle = '#fafcfe'; c.fillRect(0, 0, CW, CH);
    const plus = (x: number, y: number, size: number, from: string, to: string) => {
      c.save(); c.translate(x, y); c.transform(1, 0, -0.14, 1, 0, 0);
      const g = c.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2); g.addColorStop(0, from); g.addColorStop(1, to); c.fillStyle = g;
      const a = size * 0.36, r = size * 0.09; c.beginPath(); c.roundRect(-a / 2, -size / 2, a, size, r); c.roundRect(-size / 2, -a / 2, size, a, r); c.fill('nonzero'); c.restore();
    };
    plus(CW * 0.97, CH * 0.6, CW * 0.95, '#d5eefd', '#eef8ff');
    plus(CW * 0.02, CH * 0.79, CW * 0.62, '#e4f3fd', '#f6fbff');
  };
  const draw = () => {
    const c = ctx; c.clearRect(0, 0, CW, CH);
    wallpaper(c);
    c.fillStyle = '#111214'; c.textBaseline = 'alphabetic';
    // status bar
    c.textAlign = 'left'; c.direction = 'ltr'; c.font = '600 34px Cairo, sans-serif'; c.fillText(clock.t.split(' ')[0], 84, 84);
    [[0, 16], [10, 11], [20, 6], [30, 0]].forEach(([dx, dy]) => { c.beginPath(); c.roundRect(CW - 208 + dx * 2.2, 62 + dy * 1.2, 7, 24 - dy * 1.2, 2); c.fill(); });
    c.globalAlpha = 0.5; c.strokeStyle = '#111214'; c.lineWidth = 2; c.beginPath(); c.roundRect(CW - 118, 56, 54, 28, 8); c.stroke(); c.globalAlpha = 1; c.beginPath(); c.roundRect(CW - 114, 60, 42, 20, 5); c.fill();
    // dynamic island
    c.fillStyle = '#000'; c.beginPath(); c.roundRect(CW / 2 - 126, 22, 252, 74, 37); c.fill();
    // date, clock, logo
    c.fillStyle = '#111214'; c.textAlign = 'center'; c.direction = 'rtl'; c.font = '600 42px Cairo, sans-serif'; c.globalAlpha = 0.8; c.fillText(clock.d, CW / 2, 250); c.globalAlpha = 1;
    c.direction = 'ltr'; c.font = '600 160px Alexandria, Cairo, sans-serif'; c.fillText(clock.t.split(' ')[0], CW / 2, 460); c.direction = 'rtl'; c.font = '600 52px Cairo, sans-serif'; c.fillStyle = '#1b7cb0'; c.fillText(clock.t.split(' ')[1] || '', CW / 2, 560);
    if (lockLogo) { const lw = 400, lh = lw * lockLogo.height / lockLogo.width; c.drawImage(lockLogo, CW / 2 - lw / 2, 900 - lh / 2, lw, lh); }
    // enter button: a flat white pill with a centred label (no arrow, no shadow)
    c.fillStyle = hoverBtn ? '#33363c' : '#111214';
    c.beginPath(); c.roundRect(BTN.x - BTN.w / 2, BTN.y - BTN.h / 2, BTN.w, BTN.h, BTN.h / 2); c.fill();
    c.fillStyle = '#fff'; c.direction = 'rtl'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 54px Cairo, sans-serif';
    c.fillText('ادخل الموقع', BTN.x, BTN.y + 4);
    c.textBaseline = 'alphabetic';
    // home indicator
    c.fillStyle = '#111214'; c.globalAlpha = 0.85; c.beginPath(); c.roundRect(CW / 2 - 140, CH - 52, 280, 10, 5); c.fill(); c.globalAlpha = 1;
    phone.screenTex.needsUpdate = true; dirty = true;
  };

  // --- renderer, scene, studio lighting ---------------------------------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.domElement.className = 'ps3-gl'; host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 50, 2000);
  const pmrem = new THREE.PMREMGenerator(renderer), envRT = pmrem.fromScene(new RoomEnvironment(), 0.035);
  scene.environment = envRT.texture; scene.environmentIntensity = 1;
  const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-120, 160, 220); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfe6ff, 1.1); rim.position.set(160, 40, -180); scene.add(rim);

  // the mark printed on the back of the phone is solid black (the screen keeps the coloured logo)
  if (logoTex && logoImg) { const k = document.createElement('canvas'); k.width = logoImg.width; k.height = logoImg.height; const x = k.getContext('2d')!; x.drawImage(logoImg, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0b0c0e'; x.fillRect(0, 0, k.width, k.height); logoTex.image = k; logoTex.needsUpdate = true; }
  const phone = buildPhone(cv, logoTex), rig = new THREE.Group(), bob = new THREE.Group();
  bob.add(phone.group); rig.add(bob); scene.add(rig);
  const LIFT = 6;                                            // the phone sits a little above the middle, the hint lives under it

  // soft contact shadow on the "floor"
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; { const c = sc.getContext('2d')!, g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, '#000c'); g.addColorStop(0.5, '#0005'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
  const shTex = new THREE.CanvasTexture(sc), shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: 0.32, depthWrite: false }));
  shadow.rotation.set(-Math.PI / 2, 0, 0); shadow.scale.set(150, 70, 1); scene.add(shadow);

  // --- size ---------------------------------------------------------------------------------------------------------------------
  let vw = 1, vh = 1, dist = 600;
  const resize = () => {
    vw = host.clientWidth || innerWidth; vh = host.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(vw, vh, false);
    renderer.domElement.style.width = vw + 'px'; renderer.domElement.style.height = vh + 'px';
    camera.aspect = vw / vh; const t = Math.tan((camera.fov * Math.PI) / 360);
    const needH = (BODY.h * 1.2) / 2 / t, needW = (BODY.w * 1.55) / 2 / (t * camera.aspect);   // fit the phone, and room to turn
    dist = Math.max(needH, needW); camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
    camera.position.y = 0; shadow.position.y = -BODY.h / 2 - 7 + LIFT; dirty = true;
    if (locked) cb.onRect(screenRect());
  };

  // --- where the 3D screen is on the page (phone turned front-on) ----------------------------------------------------------------
  const v = new THREE.Vector3();
  function screenRect(): Rect {
    const ry = rig.rotation.y, rx = rig.rotation.x, by = bob.position.y;
    rig.rotation.set(0, 0, 0); bob.position.y = LIFT; scene.updateMatrixWorld(true);
    const pt = (x: number, y: number) => { v.set(x, y, 0); phone.screen.localToWorld(v); v.project(camera); return [((v.x + 1) / 2) * vw, ((1 - v.y) / 2) * vh]; };
    const [x0, y0] = pt(-SCREEN.w / 2, SCREEN.h / 2), [x1, y1] = pt(SCREEN.w / 2, -SCREEN.h / 2);
    rig.rotation.set(rx, ry, 0); bob.position.y = by; scene.updateMatrixWorld(true);
    const w = x1 - x0;   // relative to the host (the stage wrapper may be shifted by CSS, so page coordinates would be wrong)
    return { left: x0, top: y0, width: w, height: y1 - y0, k: w / CSS.w };
  }

  // --- interaction: drag to turn, inertia, a slow drift until the pointer is over the phone ----------------------------------------
  let lastTouch = 0, locked = false, turning = false, dirty = true, hover = false, drag = false, cap = false, moved = 0, px = 0, py = 0, vy = 0, vx = 0, t0 = 0, fy = 0, fx = 0, ty = 0, raf = 0, last = performance.now();
  rig.rotation.set(-0.1, -0.5, 0);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), el = renderer.domElement;
  const hit = (e: PointerEvent) => {
    const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera);
    const h = ray.intersectObject(phone.screen, false)[0]; if (!h || !h.uv) return null;
    return { x: h.uv.x * CW, y: (1 - h.uv.y) * CH };
  };
  const onBtn = (p: { x: number; y: number } | null) => !!p && Math.abs(p.x - BTN.x) < BTN.w / 2 + 40 && Math.abs(p.y - BTN.y) < BTN.h / 2 + 60;
  const onHit = (e: PointerEvent) => { const over = onBtn(hit(e)); if (over !== hoverBtn) { hoverBtn = over; draw(); } el.style.cursor = over ? 'pointer' : drag && cap ? 'grabbing' : 'grab'; };
  const down = (e: PointerEvent) => { if (locked || turning || e.button) return; lastTouch = performance.now(); drag = true; cap = false; moved = 0; px = e.clientX; py = e.clientY; vx = vy = 0; };
  const move = (e: PointerEvent) => {
    if (locked || turning) return;
    if (!drag) { onHit(e); return; }
    const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 5 && !cap) { cap = true; try { el.setPointerCapture(e.pointerId); } catch {} el.style.cursor = 'grabbing'; }
    if (!cap) return;
    vy = dx * 0.0085; vx = dy * 0.006; rig.rotation.y += vy; rig.rotation.x = Math.max(-0.7, Math.min(0.7, rig.rotation.x + vx)); dirty = true;
  };
  const up = (e: PointerEvent) => {
    if (!drag) return; drag = false; lastTouch = performance.now(); el.style.cursor = 'grab';
    if (!cap && onBtn(hit(e))) enter();                      // a tap (not a drag) on the button
    cap = false;
  };
  const enter_ = (e: PointerEvent) => { if (e.pointerType === 'mouse') hover = true; };
  const leave_ = () => { hover = false; };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('pointerenter', enter_); el.addEventListener('pointerleave', leave_);
  el.style.touchAction = 'none'; el.style.cursor = 'grab';

  function enter() {
    if (locked || turning) return;
    turning = true; t0 = performance.now(); fy = rig.rotation.y; fx = rig.rotation.x; ty = Math.round(fy / (Math.PI * 2)) * Math.PI * 2; vx = vy = 0; drag = false;
    if (reduced) t0 -= 1e4;
  }

  // back to the very first screen: the lock screen with the enter button, the phone drifting and swaying again
  function leave() {
    if (!locked) return;
    locked = false; turning = false; hover = false; hoverBtn = false; vx = vy = 0; lastTouch = 0; dirty = true; draw();
  }

  const tick = (now: number) => {
    const dt = Math.min(3, (now - last) / 16.67); last = now;
    if (turning) {
      const k = Math.min(1, (now - t0) / 800), e = ease(k);
      rig.rotation.y = fy + (ty - fy) * e; rig.rotation.x = fx * (1 - e); dirty = true;
      bob.position.y += (LIFT - bob.position.y) * 0.12 * dt;
      if (k >= 1) { turning = false; locked = true; rig.rotation.set(0, ty, 0); bob.position.y = LIFT; dirty = true; cb.onLocked(screenRect()); }
    } else if (!locked) {
      if (!drag) {
        // After a drag the phone coasts, then (if nobody touches it for a moment) it eases back to face the viewer and just sways a little,
        // so the \"enter\" button is always on screen instead of the phone slowly spinning to its back.
        rig.rotation.y += vy * dt; rig.rotation.x = Math.max(-0.7, Math.min(0.7, rig.rotation.x + vx * dt));
        const d = Math.pow(0.94, dt); vy *= d; vx *= d; rig.rotation.x += (-0.1 - rig.rotation.x) * 0.03 * dt;
        if (Math.abs(vy) < 0.0008 && now - lastTouch > 1800) {
          const base = Math.round(rig.rotation.y / (Math.PI * 2)) * Math.PI * 2, goal = base + (reduced ? -0.3 : -0.3 + Math.sin(now * 0.0007) * 0.32);
          rig.rotation.y += (goal - rig.rotation.y) * 0.05 * dt;
        }
        dirty = true;
      }
      if (!reduced) bob.position.y = LIFT + Math.sin(now * 0.0011) * 0.9; else bob.position.y = LIFT;
    }
    shadow.material.opacity = 0.32 * (1 - Math.min(1, Math.abs(bob.position.y - LIFT) * 0.12));
    if (dirty) { renderer.render(scene, camera); dirty = (turning || !locked) as boolean; }
    raf = requestAnimationFrame(tick);
  };

  resize(); draw();
  const ro = new ResizeObserver(resize); ro.observe(host);
  raf = requestAnimationFrame(tick);

  return {
    enter, leave, screenRect,
    get locked() { return locked; },
    setNow(t, d) { clock = { t, d }; draw(); },
    dispose() {
      cancelAnimationFrame(raf); ro.disconnect();
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      el.removeEventListener('pointerenter', enter_); el.removeEventListener('pointerleave', leave_);
      phone.dispose(); shTex.dispose(); envRT.dispose(); pmrem.dispose(); renderer.dispose(); el.remove();
    },
  };
}
