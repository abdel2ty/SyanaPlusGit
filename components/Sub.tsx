import Link from 'next/link';
import { LuArrowRight } from 'react-icons/lu';
import { Logo, PageHero } from '@/components/ui';

// Frame for the standalone customer pages: same logo and hero card as the rest of the site.
export default function Sub({ title, sub, icon, children }: { title: string; sub: string; icon: React.ComponentType<any>; children: React.ReactNode }) {
  return <main id="main" className="sp tools">
    <header className="sp-top"><Link href="/" className="sp-back" aria-label="رجوع للرئيسية"><LuArrowRight aria-hidden="true"/></Link><Logo/></header>
    <PageHero plain icon={icon} title={title} sub={sub}/>
    {children}
  </main>;
}
