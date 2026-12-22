import { FaFacebookF, FaInstagram, FaTiktok } from 'react-icons/fa6';

const LIST = [['فيسبوك', 'https://www.facebook.com/syanapls', FaFacebookF], ['انستجرام', 'https://www.instagram.com/syanapls', FaInstagram], ['تيك توك', 'https://www.tiktok.com/@syanapls', FaTiktok]] as const;
export default function Social() {
  return <div className="so">{LIST.map(([n, u, I]) => <a key={n} href={u} target="_blank" rel="noreferrer" aria-label={n} title={n}><I aria-hidden="true"/></a>)}<bdi dir="ltr">@syanapls</bdi></div>;
}
