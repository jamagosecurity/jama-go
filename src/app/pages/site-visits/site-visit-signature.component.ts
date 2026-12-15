import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, input, output, signal, viewChild } from '@angular/core';

/** A finger signature: draw, Clear, Save. Emits a PNG. */
@Component({
  selector: 'app-site-visit-signature',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sig-pad">
      <canvas #pad (pointerdown)="down($event)" (pointermove)="move($event)" (pointerup)="up()" (pointerleave)="up()"
        aria-label="Sign here with your finger"></canvas>
      @if (!drawn()) { <span class="sig-hint">Sign here</span> }
    </div>
    <div class="sig-actions">
      <button type="button" class="sig-btn" (click)="clear()" [disabled]="!drawn() || busy()">Clear</button>
      <button type="button" class="sig-btn sig-btn--go" (click)="save()" [disabled]="!drawn() || busy()">{{ busy() ? 'Saving…' : 'Save signature' }}</button>
    </div>
  `,
  styles: [`
    .sig-pad { position: relative; height: 150px; border: 1.5px dashed #9fb0cf; border-radius: 14px; background: #fbfcff; touch-action: none; }
    canvas { width: 100%; height: 100%; display: block; border-radius: 14px; }
    .sig-hint { position: absolute; inset: 0; display: grid; place-items: center; color: #9fb0cf; font: 700 .9rem Inter, sans-serif; pointer-events: none; }
    .sig-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px; }
    .sig-btn { min-height: 40px; padding: 0 14px; border: 1px solid #c9d5ea; border-radius: 10px; background: #fff; color: #1a3263; font: 700 .84rem Inter, sans-serif; cursor: pointer; }
    .sig-btn--go { background: #1a3263; border-color: #1a3263; color: #fff; }
    .sig-btn:disabled { opacity: .5; cursor: default; }
  `],
})
export class SiteVisitSignatureComponent implements AfterViewInit {
  readonly busy = input(false);
  readonly saved = output<Blob>();
  protected readonly drawn = signal(false);
  private readonly pad = viewChild.required<ElementRef<HTMLCanvasElement>>('pad');
  private ctx: CanvasRenderingContext2D | null = null;
  private drawing = false;

  ngAfterViewInit(): void {
    const c = this.pad().nativeElement;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.clientWidth * ratio;
    c.height = c.clientHeight * ratio;
    this.ctx = c.getContext('2d');
    this.ctx?.scale(ratio, ratio);
    if (this.ctx) { this.ctx.lineWidth = 2.4; this.ctx.lineCap = 'round'; this.ctx.lineJoin = 'round'; this.ctx.strokeStyle = '#102240'; }
  }

  protected down(e: PointerEvent): void {
    if (!this.ctx) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    this.drawing = true;
    this.ctx.beginPath();
    this.ctx.moveTo(e.offsetX, e.offsetY);
  }

  protected move(e: PointerEvent): void {
    if (!this.drawing || !this.ctx) return;
    this.ctx.lineTo(e.offsetX, e.offsetY);
    this.ctx.stroke();
    this.drawn.set(true);
  }

  protected up(): void { this.drawing = false; }

  protected clear(): void {
    const c = this.pad().nativeElement;
    this.ctx?.clearRect(0, 0, c.width, c.height);
    this.drawn.set(false);
  }

  protected save(): void {
    this.pad().nativeElement.toBlob((b) => { if (b) { this.saved.emit(b); this.clear(); } }, 'image/png');
  }
}
