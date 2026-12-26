import './fonts.css';
import './design/tokens.css';
import './design/base.css';
import './design/chrome.css';
import './design/ui.css';
import './design/customer.css';
import './design/admin.css';
import './design/system.css';
import './design/mobile.css';
import Intro from '@/components/Intro';
import Shell from '@/components/Shell';

export const metadata = {
  metadataBase: new URL('https://syanapls.vercel.app'),
  title: { default: 'صيانة بلس — تابع جهازك ودورك', template: '%s · صيانة بلس' },
  description: 'صيانة بلس: تابع حالة جهازك في التصليح، اعرف دورك في الطابور، احسب تكلفة الصيانة، واحجز ميعادك.',
  applicationName: 'صيانة بلس',
  openGraph: {
    title: 'صيانة بلس — تابع جهازك ودورك',
    description: 'تابع حالة جهازك ودورك في الصيانة خطوة بخطوة.',
    siteName: 'صيانة بلس', locale: 'ar_EG', type: 'website',
  },
  twitter: { card: 'summary_large_image' },
  icons: {
    icon: [{ url: '/favicon.png?v=5', sizes: '48x48' }, { url: '/icon-192.png?v=5', sizes: '192x192' }],
    apple: '/apple-touch-icon.png?v=5',
  },
  appleWebApp: { capable: true, title: 'صيانة بلس', statusBarStyle: 'default' as const },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="ar" dir="rtl">
    <body>
      <a className="skip" href="#main">تخطَّ إلى المحتوى</a>
      <Intro />
      <Shell>{children}</Shell>
    </body>
  </html>;
}
