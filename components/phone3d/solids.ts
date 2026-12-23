// Solid, physically lit bodies for every part of the inside view, placed on the same boxes used as tap targets.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { PartDef } from './model';

const pbr = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const board = () => tex(512, 512, g => {
  g.fillStyle = '#10332a'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#2c6b54'; g.lineWidth = 2;
  for (let i = 0; i < 90; i++) { const x = (i * 97) % 512, y = (i * 53) % 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40, y); g.lineTo(x + 70, y + 30); g.stroke(); }
  g.fillStyle = '#c9a45c'; for (let i = 0; i < 260; i++) g.fillRect((i * 61) % 508, (i * 131) % 508, 5, 3);
});
const battery = () => tex(512, 768, g => {
  g.fillStyle = '#17181b'; g.fillRect(0, 0, 512, 768);
  g.fillStyle = '#c9ccd1'; g.textAlign = 'center'; g.font = '600 46px sans-serif'; g.fillText('Li-ion Polymer', 256, 330);
  g.font = '30px sans-serif'; g.fillText('3.87V   3349mAh   12.96Wh', 256, 390); g.fillText('⚠  Do not puncture', 256, 450);
});

export function buildSolid(p: PartDef): THREE.Group {
  const out = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; out.add(m); return m; };
  const box = (w: number, h: number, d: number) => new RoundedBoxGeometry(w, h, d, 4, Math.min(w, h, d) * 0.35);
  const disc = (r: number, d: number) => new THREE.CylinderGeometry(r, r, d, 48).rotateX(Math.PI / 2);
  const steel = pbr({ color: 0xaab0b8, metalness: 1, roughness: 0.32 }), black = pbr({ color: 0x141518, metalness: 0.3, roughness: 0.45 });
  const gold = pbr({ color: 0xc9a45c, metalness: 1, roughness: 0.3 }), copper = pbr({ color: 0xb8713f, metalness: 1, roughness: 0.28 });
  for (const { c: [x, y, z], s: [w, h] } of p.boxes) {
    if (p.id === 'screen') {
      add(box(3.45, 7.25, 0.07), pbr({ color: 0x05070a, metalness: 0.2, roughness: 0.04, clearcoat: 1 }), 0, 0, z - 0.05);
      add(box(0.9, 0.22, 0.02), black, 0, 3.3, z);
    } else if (p.id === 'back') {
      add(box(3.45, 7.25, 0.09), pbr({ color: 0x3b4048, metalness: 0.35, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.45 }), 0, 0, z - 0.03);
      for (const s of [-1, 1]) { add(box(0.09, 7.1, 0.26), steel, s * 1.74, 0, z + 0.08); add(box(3.3, 0.09, 0.26), steel, 0, s * 3.62, z + 0.08); }
    } else if (p.id === 'battery') {
      add(box(w, h, 0.16), pbr({ map: battery(), metalness: 0.25, roughness: 0.55 }), x, y, z);
      add(box(w * 0.3, 0.14, 0.05), gold, x, y + h / 2 + 0.05, z);
    } else if (p.id === 'board') {
      add(box(w, h, 0.07), pbr({ map: board(), metalness: 0.2, roughness: 0.5 }), x, y, z);
      [[-0.2, 0.2, 0.34], [0.22, 0.18, 0.26], [0.18, -0.22, 0.3], [-0.24, -0.24, 0.2]].forEach(([a, b, k], i) => {
        const side = Math.min(w, h) * k; add(box(side, side, 0.07), i % 2 ? steel : black, x + a * w, y + b * h, z + 0.07); });
    } else if (p.id === 'camera' || p.id === 'selfie') {
      const r = Math.min(w, h) * (p.id === 'camera' ? 0.23 : 0.45);
      const spots = p.id === 'camera' ? [[-0.23, 0.23], [-0.23, -0.23], [0.23, 0]] : [[0, 0]];
      if (p.id === 'camera') add(box(w, h, 0.07), black, x, y, z);
      for (const [a, b] of spots) { add(disc(r, 0.14), steel, x + a * w, y + b * h, z + 0.08); add(disc(r * 0.74, 0.16), black, x + a * w, y + b * h, z + 0.09);
        add(new THREE.SphereGeometry(r * 0.45, 32, 16).scale(1, 1, 0.4), pbr({ color: 0x14224a, metalness: 0.6, roughness: 0.02, clearcoat: 1, iridescence: 1 }), x + a * w, y + b * h, z + 0.17); }
    } else if (p.id === 'coil') {
      const r = Math.min(w, h) / 2;
      for (let i = 0; i < 9; i++) add(new THREE.TorusGeometry(r * (1 - i * 0.055), 0.018, 8, 80), copper, x, y, z);
    } else if (p.id === 'speaker' || p.id === 'earpiece' || p.id === 'taptic' || p.id === 'mic') {
      add(box(w, h, 0.14), p.id === 'taptic' ? steel : black, x, y, z);
      add(box(w * 0.7, h * 0.4, 0.03), p.id === 'taptic' ? black : steel, x, y, z + 0.08);
    } else if (p.id === 'port') {
      add(box(w, h, 0.12), steel, x, y, z); add(box(w * 0.65, h * 0.35, 0.04), black, x, y, z + 0.07);
    } else add(box(w, h, p.id === 'antenna' ? 0.04 : 0.1), p.id === 'antenna' ? gold : steel, x, y, z);
  }
  return out;
}
