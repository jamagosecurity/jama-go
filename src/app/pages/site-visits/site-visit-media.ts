import { Pipe, PipeTransform, inject } from '@angular/core';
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

/**
 * Phone photos are 3–12 MB. They are scaled to 1600 px on the long side and saved as JPEG (about 250–450 KB)
 * before upload: sharp enough to read a camera label, quick on site mobile data.
 */
export async function compressPhoto(file: File, maxSide = 1600, quality = 0.82): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file; // a format the browser cannot draw (some HEIC): send as is and let the server decide
  }
}
