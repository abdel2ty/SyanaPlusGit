import { LuMapPin } from 'react-icons/lu';
import { usePhoto } from '@/lib/shop';

// Contact page header: the shop photo (set by the admin) is its background, the address sits above the title.
export default function Place({ shop }: { shop: any }) {
  const photo = usePhoto(shop.photo_url);
  const where = <><LuMapPin aria-hidden="true"/><span>{shop.address || 'مكان المحل'}</span>{shop.map_url && <b>الاتجاهات</b>}</>;
  return <header className={'hero top' + (shop.photo_url ? ' photo' : '')} style={photo ? { '--photo': `url("${photo}")` } as React.CSSProperties : undefined}>
    {(shop.address || shop.map_url) && (shop.map_url ? <a className="where" href={shop.map_url} target="_blank" rel="noreferrer">{where}</a> : <span className="where">{where}</span>)}
    <h1>كلّم {shop.contact_name}</h1><p>ابعتلنا على واتساب وهنرد عليك.</p></header>;
}
