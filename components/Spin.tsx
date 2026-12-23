'use client';
import { useRef } from 'react';
import { Logo } from './ui';

// Drag to turn the card in 3D; it settles on the nearest face. Vertical swipes still scroll the page.
export default function Spin({ children }: { children: React.ReactNode }) {
  const el = useRef<HTMLDivElement>(null), st = useRef({ x: 0, y: 0, base: 0, ry: 0, on: false, moved: false });
  const paint = (rx: number) => { el.current!.style.transform = `rotateX(${rx}deg) rotateY(${st.current.ry}deg)`; };
  const end = () => { const s = st.current; if (!s.on) return; s.on = false; s.ry = s.base = Math.round(s.ry / 180) * 180; el.current!.classList.remove('drag'); paint(0); };
  return <div className="spin"><div ref={el} className="spin-in"
    onPointerDown={e => { Object.assign(st.current, { x: e.clientX, y: e.clientY, on: true, moved: false }); }}
    onPointerMove={e => { const s = st.current; if (!s.on) return; const dx = e.clientX - s.x, dy = e.clientY - s.y;
      if (!s.moved) { if (Math.abs(dx) < 8) return; s.moved = true; e.currentTarget.setPointerCapture(e.pointerId); el.current!.classList.add('drag'); }
      s.ry = s.base + dx * 0.7; paint(Math.max(-14, Math.min(14, -dy * 0.15))); }}
    onPointerUp={end} onPointerCancel={end} onClickCapture={e => { if (st.current.moved) { e.stopPropagation(); st.current.moved = false; } }}>
    <div className="spin-front">{children}</div><div className="spin-back" aria-hidden="true"><Logo/><span>لِف الكارت تاني</span></div>
  </div></div>;
}
