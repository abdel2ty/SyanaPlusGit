// The queue's people: white, faceless figures with a heavy black line and a solid shadow. Drawn from scratch.
// Each limb is a thick stroke. All the black strokes are painted first and all the white ones on top,
// so overlapping limbs merge into one clean silhouette.
type Limb = [d: string, width: number];
type Pose = { limbs: Limb[]; head: [number, number] };

export const POSES: Pose[] = [
  // standing
  { head: [50, 26], limbs: [['M50 56V88', 25], ['M40 54L32 72L31 92', 10], ['M60 54L68 72L69 92', 10], ['M44 92L43 137', 11], ['M56 92L57 137', 11]] },
  // shifting weight
  { head: [52, 27], limbs: [['M51 56L49 88', 24], ['M42 54L34 74L40 88', 10], ['M61 55L68 73L66 93', 10], ['M45 92L38 137', 11], ['M54 92L58 114L58 137', 11]] },
  // mid-step
  { head: [47, 26], limbs: [['M49 55L51 88', 24], ['M42 55L31 70L24 86', 10], ['M57 55L66 72L74 84', 10], ['M48 91L36 114L30 136', 11], ['M54 91L63 113L72 135', 11]] },
  // running: the customer's own figure
  { head: [64, 27], limbs: [['M57 54L47 86', 23], ['M50 54L32 61L25 48', 10], ['M63 58L70 76L86 75', 10], ['M46 90L34 112L14 118', 11], ['M52 90L69 108L63 137', 11]] },
];

export function Body({ pose, ink = '#0b0d12', paper = '#fff' }: { pose: number; ink?: string; paper?: string }) {
  const p = POSES[pose % POSES.length], [x, y] = p.head;
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    {p.limbs.map(([d, w], i) => <path key={i} d={d} stroke={ink} strokeWidth={w + 7} />)}
    {p.limbs.map(([d, w], i) => <path key={i} d={d} stroke={paper} strokeWidth={w} />)}
    <circle cx={x} cy={y} r="14" fill={paper} stroke={ink} strokeWidth="4" />
  </g>;
}

export default function Figure({ pose, ink, shadow = '#0b0d12' }: { pose: number; ink?: string; shadow?: string }) {
  return <svg viewBox="0 0 100 150" aria-hidden="true" focusable="false">
    <ellipse cx="57" cy="141" rx="29" ry="7.5" fill={shadow} transform="rotate(8 57 141)" />
    <Body pose={pose} ink={ink} />
  </svg>;
}
