import {
  AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, OnDestroy, computed, effect, inject, input, output, signal, viewChild,
} from '@angular/core';
import { Observable } from 'rxjs';
import { JobDocument } from '../../models/non-moi-job.model';
import { fileBadge, fileSize } from '../../utils/job-file.util';

type Kind = 'pdf' | 'image' | 'other';

/**
 * Full-screen viewer for a job's files on the phone. Photos and PDFs show inside the app; the technician swipes
 * left/right (or taps the arrows) to go to the next file without going back to the list. Excel, Word and DWG
 * cannot be shown in a page on a phone, so those offer a Download button instead.
 */
@Component({
  selector: 'app-doc-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './doc-viewer.component.html',
  styleUrl: './doc-viewer.component.css',
})
export class DocViewerComponent implements AfterViewInit, OnDestroy {
  readonly docs = input.required<JobDocument[]>();
  readonly startIndex = input(0);
  /** Fetches one file's bytes. */
  readonly load = input.required<(doc: JobDocument) => Observable<Blob>>();
  readonly closed = output<void>();

  protected readonly index = signal(0);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly imageUrl = signal<string | null>(null);
  protected readonly pages = signal(0);

  protected readonly doc = computed(() => this.docs()[this.index()]);
  protected readonly kind = computed<Kind>(() => kindOf(this.doc()));
  protected readonly fileBadge = fileBadge;
  protected readonly fileSize = fileSize;

  private readonly pdfHost = viewChild<ElementRef<HTMLDivElement>>('pdfHost');
  private readonly blobs = new Map<string, Blob>();
  private readonly urls: string[] = [];
  private touchX = 0;
  private touchY = 0;
  private renderToken = 0;
  private readonly keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') this.next();
    else if (e.key === 'ArrowLeft') this.prev();
    else if (e.key === 'Escape') this.closed.emit();
  };

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    let started = false;
    effect(() => {
      if (started) return;
      started = true;
      this.index.set(Math.min(Math.max(this.startIndex(), 0), this.docs().length - 1));
    });
    effect(() => { const d = this.doc(); if (d) this.show(d); });
    document.addEventListener('keydown', this.keys);
    document.body.style.overflow = 'hidden';
  }

  /** Moved to <body> so it covers the whole screen: inside the page, a parent
   *  card with a transform traps a fixed overlay inside that card. */
  ngAfterViewInit(): void {
    document.body.appendChild(this.host.nativeElement);
  }

  ngOnDestroy(): void {
    this.host.nativeElement.remove();
    document.removeEventListener('keydown', this.keys);
    document.body.style.overflow = '';
    this.urls.forEach((u) => URL.revokeObjectURL(u));
  }

  protected next(): void { if (this.index() < this.docs().length - 1) this.index.update((i) => i + 1); }
  protected prev(): void { if (this.index() > 0) this.index.update((i) => i - 1); }

  protected touchStart(e: TouchEvent): void {
    if (e.touches.length !== 1) return;
    this.touchX = e.touches[0].clientX;
    this.touchY = e.touches[0].clientY;
  }

  /** A clear sideways swipe changes file; up/down scrolling and pinch-zoom are left alone. */
  protected touchEnd(e: TouchEvent): void {
    if (e.changedTouches.length !== 1 || (window.visualViewport && window.visualViewport.scale > 1.05)) return;
    const dx = e.changedTouches[0].clientX - this.touchX;
    const dy = e.changedTouches[0].clientY - this.touchY;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) this.next(); else this.prev();
  }

  protected download(): void {
    const d = this.doc();
    this.fetch(d, (blob) => {
      const url = this.url(blob, d);
      const a = document.createElement('a');
      a.href = url;
      a.download = d.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  }

  private show(d: JobDocument): void {
    const token = ++this.renderToken;
    this.error.set('');
    this.imageUrl.set(null);
    this.pages.set(0);
    const host = this.pdfHost()?.nativeElement;
    if (host) host.replaceChildren();
    if (kindOf(d) === 'other') return;

    this.fetch(d, (blob) => {
      if (token !== this.renderToken) return;
      if (kindOf(d) === 'image') this.imageUrl.set(this.url(blob, d));
      else void this.renderPdf(blob, token);
    });
  }

  private fetch(d: JobDocument, then: (blob: Blob) => void): void {
    const cached = this.blobs.get(d.id);
    if (cached) { then(cached); return; }
    this.loading.set(true);
    this.load()(d).subscribe({
      next: (blob) => { this.blobs.set(d.id, blob); this.loading.set(false); then(blob); },
      error: () => { this.loading.set(false); this.error.set('Could not open the file. Check your connection and try again.'); },
    });
  }

  private url(blob: Blob, d: JobDocument): string {
    const typed = blob.type ? blob : new Blob([blob], { type: d.contentType });
    const u = URL.createObjectURL(typed);
    this.urls.push(u);
    return u;
  }

  /** Each page drawn to a canvas as wide as the screen, sharp on high-density phone screens. */
  private async renderPdf(blob: Blob, token: number): Promise<void> {
    this.loading.set(true);
    try {
      const pdfjs = await import('pdfjs-dist');
      // A copy of node_modules/pdfjs-dist/build/pdf.worker.min.mjs named .js so the server sends it as JavaScript.
      // pdfjs-dist is pinned to an exact version in package.json so the two stay in step.
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.js';
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
      if (token !== this.renderToken) return;
      this.pages.set(pdf.numPages);
      const host = this.pdfHost()?.nativeElement;
      if (!host) return;
      const width = Math.min(host.clientWidth || window.innerWidth, 1100);
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n);
        if (token !== this.renderToken) return;
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: (width / base.width) * dpr });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${width}px`;
        canvas.className = 'dv-page';
        host.appendChild(canvas);
        await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport }).promise;
        if (n === 1) this.loading.set(false);
      }
    } catch {
      if (token === this.renderToken) this.error.set('This PDF could not be shown here. Use Download to open it.');
    } finally {
      if (token === this.renderToken) this.loading.set(false);
    }
  }
}

function kindOf(d: JobDocument | undefined): Kind {
  if (!d) return 'other';
  const name = d.fileName.toLowerCase();
  if (name.endsWith('.pdf') || d.contentType === 'application/pdf') return 'pdf';
  // HEIC only shows in Safari, so it is offered as a download like the rest.
  if (/\.(jpe?g|png|webp)$/.test(name)) return 'image';
  return 'other';
}
