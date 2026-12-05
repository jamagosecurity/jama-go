import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { HeroSceneHandle } from './hero-scene.engine';

/**
 * The hero's big screen as a real-time 3D viewport (three.js): the DSA plan draws itself, the walls rise, the
 * cameras mount and throw their coverage, a DIA scan sweeps through and the building is approved.
 *
 * three.js is loaded only in the browser, after the page is on screen, as its own chunk. Until it is ready — and
 * where WebGL is missing — the host shows its fallback background. Decorative: every fact is also in the text.
 */
@Component({
  selector: 'app-hero-scene',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.is-ready]': 'ready()', '[class.no-webgl]': 'failed()' },
  template: `<canvas #canvas></canvas><div class="h3-labels" #labels></div>`,
  styles: `
    :host { position: absolute; inset: 0; display: block; overflow: hidden; background: #0b161b; }
    canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; opacity: 0; transition: opacity .9s ease; }
    :host(.is-ready) canvas { opacity: 1; }
    :host(.no-webgl) { background: #0b161b url('/img/site/plans-desk-sm.webp') center / cover; }
    .h3-labels { position: absolute; inset: 0; pointer-events: none; }
    .h3-labels ::ng-deep .h3-chip {
      position: absolute;
      top: 0;
      left: 0;
      padding: 3px 7px;
      color: #fff;
      font: 800 10px/1 ui-monospace, "SF Mono", Menlo, Consolas, monospace;
      letter-spacing: .06em;
      white-space: nowrap;
      border: 1px solid rgb(255 255 255 / 55%);
      border-radius: 999px;
      background: #e11d2b;
      box-shadow: 0 6px 14px -6px rgb(0 0 0 / 80%);
      opacity: 0;
      transition: opacity .3s ease, background-color .4s ease;
      will-change: transform;
    }
    .h3-labels ::ng-deep .h3-chip.is-ok { background: #0f8a78; }
    @media (max-width: 740px) { .h3-labels ::ng-deep .h3-chip { padding: 2px 5px; font-size: 8px; } }
  `,
})
export class HeroSceneComponent {
  /** Which MOI step to play: 0 DSA design, 1 installation, 2 DIA inspection, 3 MOI approval. */
  readonly stage = input(0);
  /** Fires once the first frame is on screen, or straight away if the scene cannot run. */
  readonly loaded = output<void>();

  protected readonly ready = signal(false);
  protected readonly failed = signal(false);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly labels = viewChild.required<ElementRef<HTMLElement>>('labels');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private handle: HeroSceneHandle | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    let destroyed = false;
    const cleanups: (() => void)[] = [];

    effect(() => {
      const stage = this.stage();
      this.handle?.setStage(stage);
    });

    afterNextRender(async () => {
      const canvas = this.canvas().nativeElement;
      if (!webglAvailable()) {
        this.fail();
        return;
      }

      let engine: typeof import('./hero-scene.engine');
      try {
        engine = await import('./hero-scene.engine');
      } catch {
        this.fail();
        return;
      }
      if (destroyed) return;

      try {
        this.handle = engine.createHeroScene(canvas, this.labels().nativeElement, {
          still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          compact: window.matchMedia('(max-width: 740px)').matches,
          background: '#0b161b',
          onReady: () => {
            this.ready.set(true);
            this.loaded.emit();
          },
        });
      } catch {
        this.fail();
        return;
      }
      const handle = this.handle;
      handle.setStage(this.stage());

      // Keep the drawing buffer the size of the screen it sits in.
      const resize = new ResizeObserver(() => handle.resize());
      resize.observe(this.host.nativeElement);
      cleanups.push(() => resize.disconnect());

      // Only render while the hero is on screen and the tab is visible.
      let onScreen = true;
      const sync = () => handle.setActive(onScreen && document.visibilityState === 'visible');
      const seen = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      });
      seen.observe(this.host.nativeElement);
      document.addEventListener('visibilitychange', sync);
      cleanups.push(() => {
        seen.disconnect();
        document.removeEventListener('visibilitychange', sync);
      });

      // The view leans a little toward the pointer.
      if (window.matchMedia('(pointer: fine)').matches) {
        const move = (e: PointerEvent) =>
          handle.setPointer((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
        window.addEventListener('pointermove', move, { passive: true });
        cleanups.push(() => window.removeEventListener('pointermove', move));
      }

      // A lost GPU context (driver reset, too many tabs) leaves a black box: fall back to the still picture.
      const lost = (e: Event) => {
        e.preventDefault();
        this.ready.set(false);
        this.failed.set(true);
      };
      canvas.addEventListener('webglcontextlost', lost);
      cleanups.push(() => canvas.removeEventListener('webglcontextlost', lost));
    });

    destroyRef.onDestroy(() => {
      destroyed = true;
      cleanups.forEach((fn) => fn());
      this.handle?.dispose();
      this.handle = null;
    });
  }

  private fail(): void {
    this.failed.set(true);
    this.loaded.emit();
  }
}

function webglAvailable(): boolean {
  try {
    const probe = document.createElement('canvas');
    return !!(probe.getContext('webgl2') || probe.getContext('webgl'));
  } catch {
    return false;
  }
}
