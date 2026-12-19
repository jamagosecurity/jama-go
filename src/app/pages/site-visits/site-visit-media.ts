import { Directive, ElementRef, OnDestroy, Pipe, PipeTransform, afterNextRender, inject, output } from '@angular/core';
import { Observable } from 'rxjs';
import { SiteVisitService } from '../../services/site-visit.service';

/** `media.id | svMedia | async` gives a blob URL for an <img> or <audio>. */
@Pipe({ name: 'svMedia', standalone: true })
export class SiteVisitMediaPipe implements PipeTransform {
  private readonly service = inject(SiteVisitService);
  transform(mediaId: string): Observable<string> {
    return this.service.mediaUrl(mediaId);
  }
}

/** `(svSeen)="…"` fires once, when the element first comes near the screen — so a long list loads its photos as it scrolls. */
@Directive({ selector: '[svSeen]', standalone: true })
export class SiteVisitSeenDirective implements OnDestroy {
  readonly svSeen = output<void>();
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  private observer: IntersectionObserver | null = null;

  constructor() {
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') { this.svSeen.emit(); return; }
      this.observer = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        this.observer?.disconnect();
        this.observer = null;
        this.svSeen.emit();
      }, { rootMargin: '300px' });
      this.observer.observe(this.el.nativeElement);
    });
  }

  ngOnDestroy(): void { this.observer?.disconnect(); }
}

const SENDABLE = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Phone photos are 3–12 MB. They are scaled to 1600 px on the long side and saved as JPEG (about 250–450 KB)
 * before upload: sharp enough to read a camera label, quick on site mobile data.
 * Returns null for a photo this browser cannot read and the server would not take (HEIC on most Android phones).
 */
export async function compressPhoto(file: File, maxSide = 1600, quality = 0.82): Promise<Blob | null> {
  const sendable = SENDABLE.includes(file.type) || /\.(jpe?g|png|webp)$/i.test(file.name);
  const source = await decode(file);
  if (!source) return sendable ? file : null;
  try {
    const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(source.width * scale));
    canvas.height = Math.max(1, Math.round(source.height * scale));
    canvas.getContext('2d')!.drawImage(source.image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob) return sendable ? file : null;
    // Keep the original only when it is already smaller and in a format the server takes (never HEIC).
    return sendable && file.size <= blob.size ? file : blob;
  } catch {
    return sendable ? file : null;
  } finally {
    source.close();
  }
}

/** Newer phones decode with createImageBitmap (turned upright from the photo's own data); older Safari only through an <img>. */
async function decode(file: File): Promise<{ image: CanvasImageSource; width: number; height: number; close: () => void } | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
  } catch { /* try an <img> */ }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (!img.naturalWidth) throw new Error('empty');
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch {
    URL.revokeObjectURL(url);
    return null;
  }
}
