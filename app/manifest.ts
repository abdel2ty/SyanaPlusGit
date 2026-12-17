export default function manifest() {
  return { id: '/', name: 'صيانة بلس', short_name: 'صيانة بلس', description: 'تابع حالة جهازك ودورك لحظة بلحظة.',
    start_url: '/', scope: '/', display: 'standalone' as const, orientation: 'portrait' as const, dir: 'rtl' as const, lang: 'ar', categories: ['utilities', 'business'],
    background_color: '#f1f8fc', theme_color: '#f5f7fb',
    icons: [
      { src: '/icon-192.png?v=2', sizes: '192x192', type: 'image/png', purpose: 'any' as const },
      { src: '/icon-512.png?v=2', sizes: '512x512', type: 'image/png', purpose: 'any' as const },
      { src: '/icon-maskable-512.png?v=2', sizes: '512x512', type: 'image/png', purpose: 'maskable' as const },
    ],
    shortcuts: [{ name: 'دورك', url: '/?tab=queue', icons: [{ src: '/icon-192.png?v=2', sizes: '192x192' }] }] };
}
