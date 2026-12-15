export default function SoundBtn({ on, toggle }: { on: boolean; toggle: () => void }) {
  return <button type="button" className="sb" aria-pressed={on} onClick={toggle}><span aria-hidden="true"><i/><i/><i/><i/></span>{on ? 'الصوت شغال' : 'شغّل الصوت'}</button>;
}
