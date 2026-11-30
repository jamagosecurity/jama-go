/** A website photo in public/img/site, in its two sizes (800px and 1600px wide WebP). */
export interface SiteImage {
  src: string;
  srcset: string;
}

export function siteImage(name: string): SiteImage {
  return {
    src: `/img/site/${name}.webp`,
    srcset: `/img/site/${name}-sm.webp 800w, /img/site/${name}.webp 1600w`,
  };
}
