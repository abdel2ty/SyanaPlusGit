// The passport link is a secret: keep it out of search engines and out of the Referer header of outgoing links.
export const metadata = { title: 'جواز الجهاز · صيانة بلس', robots: { index: false, follow: false }, referrer: 'no-referrer' as const };
export default function PassportLayout({ children }: { children: React.ReactNode }) { return children; }
