import './fonts.css';
import './globals.css';
import './premium.css';
import './refine.css';
import './plus.css';
import './stage.css';
import './theme.css';
import PhoneOnly from '@/components/PhoneOnly';
import Intro from '@/components/Intro';
import Shell from '@/components/Shell';
export const metadata = { title: 'صيانة بلس', description: 'تابع حالة جهازك ودورك', icons: { icon: [{ url: '/favicon.png?v=4', sizes: '48x48' }, { url: '/icon-192.png?v=4', sizes: '192x192' }], apple: '/apple-touch-icon.png?v=4' }, appleWebApp: { capable: true, title: 'صيانة بلس', statusBarStyle: 'default' as const } };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ecedef' };
export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="ar" dir="rtl"><body><a className="skip" href="#main">تخطّى إلى المحتوى</a><Intro/><PhoneOnly><Shell>{children}</Shell></PhoneOnly></body></html>;
}
