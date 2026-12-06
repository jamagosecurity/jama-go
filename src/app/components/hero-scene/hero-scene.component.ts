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
 * The home hero's full-bleed 3D world (three.js): a night city around one building, where the DSA plan draws
 * itself, the walls rise, the cameras mount and throw their coverage, a DIA scan sweeps through and the building
 * is approved.
 *
 * Fills its positioned parent. `frame` is an element of the page's layout: the building is centred on it and
 * sized to fit it, so the text keeps its side whatever the screen. three.js is loaded only in the browser, after
 * the page is on screen, as its own chunk; until then (and where WebGL is missing) the host's night gradient
 * shows. Decorative: every fact in it is also in the text.
 */
@Component({
  selector: 'app-hero-scene',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class.is-ready]': 'ready()', '[class.no-webgl]': 'failed()' },
  template: `<canvas #canvas></canvas><div class="h3-labels" #labels></div>`,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      display: block;
      overflow: hidden;
      background:
        radial-gradient(60% 55% at 70% 62%, rgb(29 90 92 / 38%), transparent 70%),
        linear-gradient(180deg, #020509 0%, #06121b 45%, #0b2340 100%);
    }
    canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; opacity: 0; transition: opacity 1.2s ease; }
    :host(.is-ready) canvas { opacity: 1; }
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
  /** The part of the page the building should fill. */
  readonly frame = input<HTMLElement | null>(null);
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
      const hostEl = this.host.nativeElement;

      // Centre the building on the layout's frame element, and keep it there as the page reflows.
      const fit = () => {
        const frame = this.frame();
        const h = hostEl.getBoundingClientRect();
        if (!frame || !h.width || !h.height) return;
        const f = frame.getBoundingClientRect();
        handle.setFrame(
          (f.left + f.width / 2 - h.left) / h.width,
          (f.top + f.height / 2 - h.top) / h.height,
          f.width / h.width,
          f.height / h.height,
        );
      };
      fit();
      handle.setStage(this.stage());

      const resize = new ResizeObserver(() => {
        handle.resize();
        fit();
      });
      resize.observe(hostEl);
      const frameEl = this.frame();
      if (frameEl) resize.observe(frameEl);
      // Fonts and the entrance animations settle after the first layout.
      const late = setTimeout(fit, 1500);
      document.fonts?.ready.then(() => !destroyed && fit());
      cleanups.push(() => {
        resize.disconnect();
        clearTimeout(late);
      });

      // Only render while the hero is on screen and the tab is visible.
      let onScreen = true;
      const sync = () => handle.setActive(onScreen && document.visibilityState === 'visible');
      const seen = new IntersectionObserver(([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      });
      seen.observe(hostEl);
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

      // A lost GPU context (driver reset, too many tabs) would leave a black box: fall back to the gradient.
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
