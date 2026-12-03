/** A website photo in public/img/site, in its two sizes (small and full-size WebP). */
export interface SiteImage {
  src: string;
  srcset: string;
}

const editorialPhotos = new Set(['doha-security-camera', 'lobby-access-reader', 'villa-lighting-control']);

export function siteImage(name: string): SiteImage {
  const fullWidth = editorialPhotos.has(name) ? 1536 : 1600;
  return {
    src: `/img/site/${name}.webp`,
    srcset: `/img/site/${name}-sm.webp 800w, /img/site/${name}.webp ${fullWidth}w`,
  };
}
