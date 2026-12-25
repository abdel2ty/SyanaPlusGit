export default function manifest() {
  return {
    id: '/', name: 'صيانة بلس', short_name: 'صيانة بلس',
    description: 'تابع حالة جهازك ودورك في صيانة بلس، واحسب تكلفة الإصلاح واحجز ميعادك.',
    start_url: '/', scope: '/', display: 'standalone' as const, orientation: 'portrait' as const,
    dir: 'rtl' as const, lang: 'ar', categories: ['utilities', 'business'],
    background_color: '#f3f5f9', theme_color: '#f3f5f9',
    icons: [
      { src: '/icon-192.png?v=5', sizes: '192x192', type: 'image/png', purpose: 'any' as const },
      { src: '/icon-512.png?v=5', sizes: '512x512', type: 'image/png', purpose: 'any' as const },
      { src: '/icon-maskable-512.png?v=5', sizes: '512x512', type: 'image/png', purpose: 'maskable' as const },
    ],
    shortcuts: [
      { name: 'دورك', url: '/?tab=queue', icons: [{ src: '/icon-192.png?v=5', sizes: '192x192' }] },
      { name: 'الرئيسية', url: '/', icons: [{ src: '/icon-192.png?v=5', sizes: '192x192' }] },
    ],
  };
}
