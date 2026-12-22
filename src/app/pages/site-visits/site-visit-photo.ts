import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { getApiErrorMessage } from '../../utils/api-error.util';
import { SiteVisitMedia } from '../../models/site-visit.model';
import { SiteVisitService } from '../../services/site-visit.service';
import { SiteVisitMediaPipe } from './site-visit-media';

/** How a photo sits in its square: turned (0/90/180/270, clockwise), zoomed (1–4), and the centre point of the square
 * as fractions of the turned photo. The PDF cuts exactly the same square on the server. */
export interface PhotoFrame { rotation: number; zoom: number; focusX: number; focusY: number }

export const PLAIN_FRAME: PhotoFrame = { rotation: 0, zoom: 1, focusX: 0.5, focusY: 0.5 };
const MAX_ZOOM = 4;

/** Any photo with an id and (maybe) a saved frame. */
export interface FramedPhoto { id: string; rotation?: number | null; zoom?: number | null; focusX?: number | null; focusY?: number | null }

export function frameOf(m: FramedPhoto): PhotoFrame {
  return { rotation: m.rotation ?? 0, zoom: m.zoom ?? 1, focusX: m.focusX ?? 0.5, focusY: m.focusY ?? 0.5 };
}

/** The turned photo's size and the square's side, in photo pixels. */
function geometry(f: PhotoFrame, w: number, h: number) {
  const turned = f.rotation % 180 !== 0;
  const W = turned ? h : w;
  const H = turned ? w : h;
  return { W, H, S: Math.min(W, H) / Math.min(Math.max(f.zoom, 1), MAX_ZOOM) };
}

/** Keeps the square inside the photo. */
export function clampFrame(f: PhotoFrame, w: number, h: number): PhotoFrame {
  const { W, H, S } = geometry(f, w, h);
  const fit = (v: number, half: number) => Math.min(Math.max(v, half), 1 - half);
  return { ...f, zoom: Math.min(Math.max(f.zoom, 1), MAX_ZOOM), focusX: fit(f.focusX, S / (2 * W)), focusY: fit(f.focusY, S / (2 * H)) };
}

/** A photo shown in a square exactly as it will be in the PDF. */
@Component({
  selector: 'sv-photo',
  standalone: true,
  imports: [AsyncPipe, SiteVisitMediaPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="svp-box" [style]="box()">
      <img [src]="media().id | svMedia | async" alt="" draggable="false" [style]="img()" (load)="loaded($event)" />
    </span>`,
  styles: [`
    :host { position: relative; display: block; width: 100%; height: 100%; overflow: hidden; }
    .svp-box { position: absolute; inset: 0; display: block; }
    img { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; display: block; user-select: none; -webkit-user-drag: none; }
  `],
})
export class SiteVisitPhotoComponent {
  readonly media = input.required<FramedPhoto>();
  /** A frame being adjusted; otherwise the photo's saved one. */
  readonly frame = input<PhotoFrame | null>(null);
  readonly sized = output<{ w: number; h: number }>();
  private readonly size = signal<{ w: number; h: number } | null>(null);

  private readonly layout = computed(() => {
    const s = this.size();
    if (!s) return null;
    const f = clampFrame(this.frame() ?? frameOf(this.media()), s.w, s.h);
    const { W, H, S } = geometry(f, s.w, s.h);
    return { f, W, H, S, w: s.w, h: s.h };
  });

  protected readonly box = computed(() => {
    const l = this.layout();
    if (!l) return {};
    return {
      inset: 'auto',
      width: `${(100 * l.W) / l.S}%`, height: `${(100 * l.H) / l.S}%`,
      left: `${100 * (0.5 - (l.f.focusX * l.W) / l.S)}%`, top: `${100 * (0.5 - (l.f.focusY * l.H) / l.S)}%`,
    };
  });

  protected readonly img = computed(() => {
    const l = this.layout();
    if (!l) return {};
    return {
      'object-fit': 'fill',
      width: `${(100 * l.w) / l.W}%`, height: `${(100 * l.h) / l.H}%`,
      left: '50%', top: '50%', transform: `translate(-50%, -50%) rotate(${l.f.rotation}deg)`,
    };
  });

  protected loaded(e: Event): void {
    const el = e.target as HTMLImageElement;
    if (!el.naturalWidth) return;
    const s = { w: el.naturalWidth, h: el.naturalHeight };
    this.size.set(s);
    this.sized.emit(s);
  }
}

/** "Adjust photo": drag to move, pinch / wheel / slider to zoom, turn 90°. What is in the square is what the PDF shows. */
@Component({
  selector: 'sv-photo-frame',
  standalone: true,
  imports: [SiteVisitPhotoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="svf" role="dialog" aria-label="Adjust photo" (click)="closed.emit()">
      <div class="svf-card" (click)="$event.stopPropagation()">
        <header class="svf-head">
          <b>Adjust photo</b>
          <span>Drag to move · pinch or slide to zoom</span>
        </header>
        <div class="svf-stage" #stage
          (pointerdown)="down($event)" (pointermove)="move($event)" (pointerup)="up($event)" (pointercancel)="up($event)"
          (wheel)="wheel($event)">
          <sv-photo [media]="media()" [frame]="frame()" (sized)="size.set($event)" />
          <span class="svf-grid" aria-hidden="true"></span>
        </div>
        <label class="svf-zoom">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5M8 10.5h5" /></svg>
          <input type="range" min="1" [max]="maxZoom" step="0.01" [value]="frame().zoom" (input)="zoomTo(+$any($event.target).value)" aria-label="Zoom" />
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5M8 10.5h5M10.5 8v5" /></svg>
        </label>
        <div class="svf-bar">
          <button type="button" class="svf-btn" (click)="rotate()">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 1-2.6-5.9M20 4v5h-5" /></svg> Rotate
          </button>
          <button type="button" class="svf-btn svf-btn--ghost" (click)="put(plain)">Reset</button>
        </div>
        <div class="svf-actions">
          <button type="button" class="svf-btn svf-btn--ghost" (click)="closed.emit()">Cancel</button>
          <button type="button" class="svf-btn svf-btn--navy" (click)="save()" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save' }}</button>
        </div>
        @if (error()) { <p class="svf-error">{{ error() }}</p> }
      </div>
    </div>`,
  styles: [`
    .svf { position: fixed; inset: 0; z-index: 120; display: grid; place-items: center; padding: 14px; background: rgba(8, 16, 32, .88); }
    .svf-card { width: min(440px, 100%); padding: 16px; border-radius: 20px; background: #fff; box-shadow: 0 24px 60px rgba(0, 0, 0, .35);
      font-family: Inter, sans-serif; color: #102240; }
    .svf-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px; margin-bottom: 12px; }
    .svf-head b { font: 800 1.05rem Sora, Inter, sans-serif; color: #1a3263; }
    .svf-head span { font-size: .78rem; color: #5b6b82; }
    .svf-stage { position: relative; aspect-ratio: 1; border-radius: 14px; overflow: hidden; background: #0e1a33; touch-action: none; cursor: grab; }
    .svf-stage:active { cursor: grabbing; }
    .svf-grid { position: absolute; inset: 0; pointer-events: none; border: 2px solid rgba(255, 255, 255, .9); border-radius: 14px;
      background:
        linear-gradient(to right, transparent calc(33.33% - .5px), rgba(255,255,255,.45) calc(33.33% - .5px), rgba(255,255,255,.45) calc(33.33% + .5px), transparent calc(33.33% + .5px),
          transparent calc(66.66% - .5px), rgba(255,255,255,.45) calc(66.66% - .5px), rgba(255,255,255,.45) calc(66.66% + .5px), transparent calc(66.66% + .5px)),
        linear-gradient(to bottom, transparent calc(33.33% - .5px), rgba(255,255,255,.45) calc(33.33% - .5px), rgba(255,255,255,.45) calc(33.33% + .5px), transparent calc(33.33% + .5px),
          transparent calc(66.66% - .5px), rgba(255,255,255,.45) calc(66.66% - .5px), rgba(255,255,255,.45) calc(66.66% + .5px), transparent calc(66.66% + .5px)); }
    .svf-zoom { display: flex; align-items: center; gap: 10px; margin: 14px 2px 4px; }
    .svf-zoom svg { flex: none; width: 20px; height: 20px; fill: none; stroke: #5b6b82; stroke-width: 2; stroke-linecap: round; }
    .svf-zoom input { flex: 1; accent-color: #325aa0; height: 28px; }
    .svf-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; }
    .svf-actions { display: grid; grid-template-columns: 1fr 1.4fr; gap: 8px; margin-top: 12px; padding-top: 12px; border-top: 1px solid #e6ecf6; }
    .svf-actions .svf-btn { justify-content: center; }
    .svf-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 1px solid #d9e1f0; border-radius: 12px;
      background: #fff; color: #1a3263; font: 700 .86rem Inter, sans-serif; cursor: pointer; }
    .svf-btn svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
    .svf-btn--ghost { border-color: transparent; background: #eef2fa; }
    .svf-btn--navy { background: #1a3263; border-color: #1a3263; color: #fff; }
    .svf-btn:disabled { opacity: .6; cursor: default; }
    .svf-error { margin: 10px 0 0; color: #b4231f; font-size: .84rem; font-weight: 600; }
  `],
})
export class SiteVisitFrameComponent {
  private readonly service = inject(SiteVisitService);
  readonly media = input.required<SiteVisitMedia>();
  readonly saved = output<SiteVisitMedia>();
  readonly closed = output<void>();

  protected readonly maxZoom = MAX_ZOOM;
  protected readonly plain = PLAIN_FRAME;
  protected readonly size = signal<{ w: number; h: number } | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  private readonly edited = signal<PhotoFrame | null>(null);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  private readonly pointers = new Map<number, { x: number; y: number }>();

  /** The frame on screen; changes are kept inside the photo. */
  protected readonly frame = computed(() => this.edited() ?? frameOf(this.media()));

  protected put(f: PhotoFrame): void {
    const s = this.size();
    this.edited.set(s ? clampFrame(f, s.w, s.h) : f);
  }

  protected zoomTo(zoom: number): void { this.put({ ...this.frame(), zoom }); }

  protected rotate(): void {
    this.put({ ...this.frame(), rotation: (this.frame().rotation + 90) % 360, focusX: 0.5, focusY: 0.5 });
  }

  protected wheel(e: WheelEvent): void {
    e.preventDefault();
    this.zoomTo(this.frame().zoom * Math.exp(-e.deltaY * 0.0015));
  }

  protected down(e: PointerEvent): void {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  protected up(e: PointerEvent): void { this.pointers.delete(e.pointerId); }

  protected move(e: PointerEvent): void {
    const last = this.pointers.get(e.pointerId);
    const s = this.size();
    if (!last || !s) return;
    const before = [...this.pointers.values()];
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const f = this.frame();
    if (this.pointers.size >= 2) {
      // Pinch: the change in distance between two fingers zooms.
      const after = [...this.pointers.values()];
      const d = (p: { x: number; y: number }[]) => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      if (d(before) > 0) this.zoomTo(f.zoom * (d(after) / d(before)));
      return;
    }
    // Drag: the photo follows the finger, so the square's centre moves the other way.
    const box = this.stage().nativeElement.getBoundingClientRect().width || 1;
    const turned = f.rotation % 180 !== 0;
    const W = turned ? s.h : s.w;
    const H = turned ? s.w : s.h;
    const S = Math.min(W, H) / f.zoom;
    this.put({ ...f, focusX: f.focusX - ((e.clientX - last.x) / box) * (S / W), focusY: f.focusY - ((e.clientY - last.y) / box) * (S / H) });
  }

  protected save(): void {
    if (this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    this.service.setFrame(this.media().id, this.frame()).subscribe({
      next: (m) => { this.saving.set(false); this.saved.emit(m); },
      error: (e) => { this.saving.set(false); this.error.set(getApiErrorMessage(e, 'Not saved — try again.')); },
    });
  }
}
