'use client';
import { LuMapPin, LuNavigation } from 'react-icons/lu';

// Shop photo and address, both set from the admin settings.
export default function Place({ shop }: { shop: any }) {
  if (!shop.photo_url && !shop.address && !shop.map_url) return null;
  return <div className={'place' + (shop.photo_url ? ' has' : '')}>
    {shop.photo_url && <img src={shop.photo_url} alt="صورة المحل"/>}
    <div><h2><LuMapPin aria-hidden="true"/>إحنا هنا</h2>{shop.address && <p>{shop.address}</p>}
      {shop.map_url && <a href={shop.map_url} target="_blank" rel="noreferrer"><LuNavigation aria-hidden="true"/>افتح الاتجاهات</a>}</div>
  </div>;
}
