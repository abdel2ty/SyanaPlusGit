// A realistic phone built from real geometry (rounded extrusions with bevels, cylinders, tori) and physically based materials.
// Units are millimetres. x right, y up, z toward the viewer (the screen side). It is lit by the scene's environment map, so the
// titanium, the glass and the lenses pick up reflections that slide across them as the phone turns.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const BODY = { w: 77.6, h: 163.4, d: 8.25, r: 12.2 };
export const SCREEN = { w: 74, h: (74 * 932) / 430, r: 9.8 };   // same ratio as the 430 x 932 css viewport shown inside
export const CSS = { w: 430, h: 932 };

function rr(w: number, h: number, r: number) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
// Rounded slab, centred on z = 0, `w` x `h` x `t` in total (the bevel is included in the size).
function slab(w: number, h: number, r: number, t: number, bevel: number, seg = 8) {
  const b = Math.min(bevel, t / 2 - 0.001);
  const g = new THREE.ExtrudeGeometry(rr(w - 2 * b, h - 2 * b, Math.max(0.2, r - b)), { depth: t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 48 });
  g.translate(0, 0, -(t - 2 * b) / 2);
  return g;
}
const along = (g: THREE.BufferGeometry) => g.rotateX(Math.PI / 2);   // cylinders: make their axis run along z (tori already do)

export interface PhoneParts { group: THREE.Group; screen: THREE.Mesh; screenTex: THREE.CanvasTexture; dispose: () => void }

export function buildPhone(screenCanvas: HTMLCanvasElement, logo: THREE.Texture | null): PhoneParts {
  const { w: W, h: H, d: D, r: R } = BODY, group = new THREE.Group(), disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => { track(geo); const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); group.add(m); return m; };

  // --- materials (natural titanium iPhone Pro) ----------------------------------------------------------------------------
  const titanium = track(new THREE.MeshPhysicalMaterial({ color: 0x9b968d, metalness: 1, roughness: 0.34, clearcoat: 0.15, clearcoatRoughness: 0.45, envMapIntensity: 1.1 }));
  const titaniumLight = track(new THREE.MeshPhysicalMaterial({ color: 0xb4afa6, metalness: 1, roughness: 0.24, envMapIntensity: 1.2 }));
  const blackGlass = track(new THREE.MeshPhysicalMaterial({ color: 0x020203, metalness: 0, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1 }));
  // frosted back glass: matte, slightly warm grey; the camera plateau is the same glass but polished
  const backGlass = track(new THREE.MeshPhysicalMaterial({ color: 0x8d887f, metalness: 0.05, roughness: 0.62, clearcoat: 0.25, clearcoatRoughness: 0.6, envMapIntensity: 0.8 }));
  const plateau = track(new THREE.MeshPhysicalMaterial({ color: 0x9a958c, metalness: 0.05, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1 }));
  const lensGlass = track(new THREE.MeshPhysicalMaterial({ color: 0x02030a, metalness: 0.3, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6 }));
  const lensCoat = track(new THREE.MeshPhysicalMaterial({ color: 0x1a1f3a, metalness: 0.7, roughness: 0.12, clearcoat: 1, envMapIntensity: 1.8 }));
  const dark = track(new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.7, metalness: 0.2 }));
  const band = track(new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.8, metalness: 0.1 }));

  // --- frame: one bevelled titanium slab for the whole body ---------------------------------------------------------------
  add(slab(W, H, R, D, 1.15, 10), titanium);

  // --- front glass (a thin inset sits proud of the frame, leaving a fine titanium rim around it) ------------------------------
  const gT = 0.55, gFront = D / 2 + 0.06;
  add(slab(W - 1.3, H - 1.3, R - 0.65, gT, 0.18, 5), blackGlass, 0, 0, gFront - gT / 2);

  // --- the screen: a plane that shows the canvas, with the glass reflecting over it -------------------------------------------
  const sg = track(new THREE.ShapeGeometry(rr(SCREEN.w, SCREEN.h, SCREEN.r), 48)), pos = sg.attributes.position, uv = sg.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / SCREEN.w + 0.5, pos.getY(i) / SCREEN.h + 0.5);
  const screenTex = track(new THREE.CanvasTexture(screenCanvas));
  screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 8; screenTex.generateMipmaps = true; screenTex.minFilter = THREE.LinearMipmapLinearFilter;
  const screen = add(sg, track(new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })), 0, 0, gFront + 0.012);
  screen.name = 'screen';
  // Cover glass: black, so it adds only the reflection of the room on top of the picture.
  add(sg, track(new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 0, roughness: 0.04, envMapIntensity: 0.9, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), 0, 0, gFront + 0.03);

  // --- back glass + camera plateau --------------------------------------------------------------------------------------------
  const zb = -(D / 2 + 0.06);
  add(slab(W - 1.3, H - 1.3, R - 0.65, gT, 0.18, 5), backGlass, 0, 0, zb + gT / 2);
  // A real iPhone Pro has a rounded-square plateau in the top corner (not a full-width bar): about 37 x 38.5 mm, 1 mm proud.
  // Seen from the back it is top-left, i.e. x > 0 in these (front) coordinates.
  const pT = 1.0, pW = 37, pH = 38.5, pX = W / 2 - 1.5 - pW / 2, pY = H / 2 - 1.5 - pH / 2, zp = zb - pT;
  add(slab(pW, pH, 9.2, pT, 0.3, 6), plateau, pX, pY, zb - pT / 2);

  const lens = (x: number, y: number) => {
    const g = new THREE.Group(); g.position.set(x, y, zp);
    const part = (geo: THREE.BufferGeometry, mat: THREE.Material, z: number) => { track(geo); const m = new THREE.Mesh(geo, mat); m.position.z = z; g.add(m); };
    part(along(new THREE.CylinderGeometry(7.4, 7.5, 1.6, 72)), titaniumLight, -0.8);          // outer metal ring (stands 1.6 mm proud of the plateau)
    part(along(new THREE.CylinderGeometry(6.35, 6.35, 1.7, 72)), dark, -0.85);                // gap
    part(along(new THREE.CylinderGeometry(5.9, 5.9, 1.74, 72)), lensGlass, -0.87);            // front glass
    part(new THREE.TorusGeometry(4.3, 0.2, 16, 72), titaniumLight, -1.74);                    // inner ring
    part(along(new THREE.CylinderGeometry(3.2, 3.2, 0.3, 64)), lensCoat, -1.7);               // coated element
    part(along(new THREE.CylinderGeometry(1.0, 1.0, 0.32, 40)), lensGlass, -1.72);
    group.add(g);
  };
  lens(pX + 9.3, pY + 9.4); lens(pX + 9.3, pY - 9.4); lens(pX - 8.4, pY);
  const fx = pX - 11.6;
  const flash = new THREE.Mesh(track(along(new THREE.CylinderGeometry(2.6, 2.6, 0.5, 40))), track(new THREE.MeshStandardMaterial({ color: 0xf3ead2, roughness: 0.4, metalness: 0.1, emissive: 0x4a4228, emissiveIntensity: 0.3 })));
  flash.position.set(fx, pY + 13.2, zp - 0.2); group.add(flash);
  const ring = new THREE.Mesh(track(new THREE.TorusGeometry(2.8, 0.22, 12, 40)), titaniumLight); ring.position.set(fx, pY + 13.2, zp - 0.26); group.add(ring);
  const lidar = new THREE.Mesh(track(along(new THREE.CylinderGeometry(2.3, 2.3, 0.5, 40))), lensGlass); lidar.position.set(fx, pY - 13.2, zp - 0.2); group.add(lidar);
  const mic = new THREE.Mesh(track(along(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 20))), dark); mic.position.set(fx, pY + 5.6, zp - 0.18); group.add(mic);

  // brand mark on the back glass
  if (logo) {
    const ar = (logo.image?.width || 4) / (logo.image?.height || 1), lw = 30;
    const m = new THREE.Mesh(track(new THREE.PlaneGeometry(lw, lw / ar)), track(new THREE.MeshBasicMaterial({ map: logo, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false })));
    m.position.set(0, -22, zb - 0.02); m.rotation.y = Math.PI; group.add(m);
  }

  // --- side buttons -----------------------------------------------------------------------------------------------------------
  const key = (side: number, fromTop: number, len: number) => {
    const g = track(new RoundedBoxGeometry(1.5, len, 3.0, 3, 0.45)), m = new THREE.Mesh(g, titaniumLight);
    m.position.set(side * (W / 2 - 0.25), H / 2 - fromTop - len / 2, 0); group.add(m);
  };
  key(-1, 27, 7); key(-1, 40, 11.5); key(-1, 55, 11.5);    // action button, volume up, volume down
  key(1, 48, 17); key(1, 118, 11);                          // power, camera control

  // antenna cuts: thin dark bands that run across the frame, like on the real phone
  for (const sx of [-1, 1]) for (const y of [H / 2 - 24, -H / 2 + 24]) {
    const g = track(new THREE.BoxGeometry(0.14, 0.55, D - 2.6)), m = new THREE.Mesh(g, band); m.position.set(sx * (W / 2 + 0.01), y, 0); group.add(m);
  }
  for (const sy of [-1, 1]) for (const x of [-W / 2 + 20, W / 2 - 20]) {
    const g = track(new THREE.BoxGeometry(0.55, 0.14, D - 2.6)), m = new THREE.Mesh(g, band); m.position.set(x, sy * (H / 2 + 0.01), 0); group.add(m);
  }

  // --- bottom edge: USB-C and the two speaker grilles ---------------------------------------------------------------------------
  add(new RoundedBoxGeometry(8.8, 0.7, 3.0, 2, 0.3), dark, 0, -H / 2 + 0.28, 0);
  const holes = track(new THREE.CircleGeometry(0.4, 14)); holes.rotateX(Math.PI / 2);
  const inst = new THREE.InstancedMesh(holes, dark, 12), mm = new THREE.Matrix4(); let n = 0;
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { mm.makeTranslation(s * (13 + i * 1.55), -H / 2 - 0.02, (i % 2 ? 0.6 : -0.6)); inst.setMatrixAt(n++, mm); }
  group.add(inst); disposables.push({ dispose: () => inst.dispose() });

  return { group, screen, screenTex, dispose: () => disposables.forEach(d => d.dispose()) };
}
