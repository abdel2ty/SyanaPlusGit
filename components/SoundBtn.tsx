import { LuVolume2, LuVolumeX } from 'react-icons/lu';

export default function SoundBtn({ on, toggle }: { on: boolean; toggle: () => void }) {
  const Ic = on ? LuVolume2 : LuVolumeX;
  return <button type="button" className="sb" aria-pressed={on} onClick={toggle}>
    <Ic className="sb-ic" aria-hidden="true" />
    <span aria-hidden="true"><i/><i/><i/><i/></span>
    {on ? 'الصوت شغال' : 'شغّل الصوت'}</button>;
}
