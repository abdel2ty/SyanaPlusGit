import { PiStar, PiStarFill } from 'react-icons/pi';
const WORDS = ['اختار تقييمك', 'ضعيف', 'مقبول', 'كويس', 'جيد جدًا', 'ممتاز'];
export default function Stars({ n, onPick }: { n: number; onPick?: (n: number) => void }) {
  const icons = [1, 2, 3, 4, 5].map(i => { const I = i <= n ? PiStarFill : PiStar; return onPick
    ? <button type="button" key={i} aria-label={`${i} من 5`} aria-pressed={i <= n} onClick={() => onPick(i)}><I className={i <= n ? 'on' : ''}/></button>
    : <I key={i} className={i <= n ? 'on' : ''}/>; });
  if (!onPick) return <span className="stars" role="img" aria-label={`${n} من 5`}>{icons}</span>;
  return <div className="rate-pick"><span className="stars pick">{icons}</span><small aria-live="polite">{WORDS[n]}</small></div>;
}
