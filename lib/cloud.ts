// Photos are only links (for example Cloudinary). These helpers check a link and ask Cloudinary for a lighter copy.
export const okUrl = (u: string) => /^https:\/\/\S+$/i.test(u.trim());
// Works with or without a version number in the link. `square` crops on Cloudinary's side, for gallery thumbnails.
export const cld = (u: string, w = 900, square = false) => /^https:\/\/res\.cloudinary\.com\//.test(u) ? u.replace('/upload/', `/upload/f_auto,q_auto:eco,w_${w}${square ? `,h_${w},c_fill` : ',c_limit'}/`) : u;
// Several widths of the same photo, so a phone downloads the 480 px copy instead of the 900 px one. Empty for links that are not Cloudinary.
export const cldSet = (u: string, ws = [480, 720, 960]) => /^https:\/\/res\.cloudinary\.com\//.test(u) ? ws.map(w => `${cld(u, w)} ${w}w`).join(', ') : undefined;

// Optional direct upload from the admin: set NEXT_PUBLIC_CLOUDINARY_CLOUD and NEXT_PUBLIC_CLOUDINARY_PRESET (an UNSIGNED preset) and the camera button appears.
const CLOUD = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD, PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_PRESET;
export const canUpload = !!(CLOUD && PRESET);
// Phone photos are 4-10 MB: shrink to 1600px before sending, so the upload takes seconds on mobile data.
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise<Blob>((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('shrink')), 'image/jpeg', 0.85));
  } catch { return file; }
}
export async function uploadPhoto(file: File): Promise<string> {
  if (!canUpload) throw new Error('not configured');
  const f = new FormData(); f.append('file', await shrink(file)); f.append('upload_preset', PRESET!); f.append('folder', 'syana-plus');
  const r = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: 'POST', body: f }), j = await r.json().catch(() => ({}));
  if (!r.ok || !j.secure_url) throw new Error(j?.error?.message || 'upload failed');
  return j.secure_url as string;
}
