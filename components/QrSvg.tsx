'use client';
// Client-side QR as one SVG path (library: qrcode-generator, ~20 kB, loaded only when someone opens a QR).
import qrcode from 'qrcode-generator';
export default function QrSvg({ text, label }: { text: string; label: string }) {
  const qr = qrcode(0, 'M'); qr.addData(text); qr.make();
  const n = qr.getModuleCount(); let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
  return <svg className="px-qr-svg" viewBox={`0 0 ${n + 8} ${n + 8}`} role="img" aria-label={label} shapeRendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d={d} fill="#0b1f28"/></svg>;
}
