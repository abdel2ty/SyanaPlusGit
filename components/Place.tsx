// Contact page header: the shop photo (set by the admin) is its background.
export default function Place({ shop }: { shop: any }) {
  return <>
    <header className={'hero top' + (shop.photo_url ? ' photo' : '')} style={shop.photo_url ? { '--photo': `url("${shop.photo_url}")` } as React.CSSProperties : undefined}>
      <h1>كلّم {shop.contact_name}</h1><p>ابعتلنا على واتساب وهنرد عليك.</p></header>
    {(shop.address || shop.map_url) && <div className="where"><p>{shop.address || 'مكان المحل'}</p>
      {shop.map_url && <a href={shop.map_url} target="_blank" rel="noreferrer">الاتجاهات ←</a>}</div>}
  </>;
}
