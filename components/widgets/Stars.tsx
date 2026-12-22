import { PiStarFill } from 'react-icons/pi';
export default function Stars({ n, onPick }: { n: number; onPick?: (n: number) => void }) {
  return <span className={'stars' + (onPick ? ' pick' : '')} role={onPick ? 'group' : 'img'} aria-label={`${n} من 5`}>{[1, 2, 3, 4, 5].map(i => onPick
    ? <button type="button" key={i} aria-label={`${i} من 5`} aria-pressed={i <= n} onClick={() => onPick(i)}><PiStarFill className={i <= n ? 'on' : ''}/></button>
    : <PiStarFill key={i} className={i <= n ? 'on' : ''}/>)}</span>;
}
