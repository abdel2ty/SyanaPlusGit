import { PiFacebookLogoDuotone, PiInstagramLogoDuotone, PiTiktokLogoDuotone } from 'react-icons/pi';

const LIST = [['فيسبوك', 'https://www.facebook.com/syanapls', PiFacebookLogoDuotone], ['انستجرام', 'https://www.instagram.com/syanapls', PiInstagramLogoDuotone], ['تيك توك', 'https://www.tiktok.com/@syanapls', PiTiktokLogoDuotone]] as const;
export default function Social() {
  return <div className="so"><h2>تابعنا <bdi dir="ltr">@syanapls</bdi></h2><div>{LIST.map(([n, u, I]) => <a key={n} href={u} target="_blank" rel="noreferrer"><I aria-hidden="true"/><span>{n}</span></a>)}</div></div>;
}
