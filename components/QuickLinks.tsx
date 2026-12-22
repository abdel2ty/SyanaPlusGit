import Link from 'next/link';
import { LuCalendarCheck, LuShoppingBag, LuStar, LuStethoscope } from 'react-icons/lu';

const LINKS = [['/book', 'احجز ميعاد', 'من غير انتظار', LuCalendarCheck], ['/tools', 'افحص موبايلك', 'شاشة ولمس وصوت', LuStethoscope], ['/shop', 'الإكسسوارات', 'اطلب على واتساب', LuShoppingBag], ['/reviews', 'آراء العملاء', 'قيّم تجربتك', LuStar]] as const;
export default function QuickLinks() {
  return <div className="quickgrid">{LINKS.map(([href, name, hint, Icon]) => <Link key={href} href={href}><Icon aria-hidden="true"/><b>{name}</b><small>{hint}</small></Link>)}</div>;
}
