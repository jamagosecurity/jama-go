import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/** Gradient ids must be unique on the page: the header and footer both draw the logo. */
let nextId = 0;

/**
 * The Jama Go logo: the "radar G" mark (a G-shaped ring around a scanning radar screen) and the
 * JAMA GO wordmark, drawn as outlines so it looks the same everywhere. `JAMA` takes the text colour;
 * `GO` is a mint gradient. The source drawing lives in public/brand/jamago-logo.svg.
 */
@Component({
  selector: 'app-logo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'img',
    'aria-label': 'Jama Go Security Equipment',
    '[class.footer]': "variant === 'footer'",
    '[class.light]': "tone === 'light' || variant === 'footer'",
  },
  template: `
    <span class="mark" [innerHTML]="svg"></span>
    @if (variant === 'footer') {
      <span class="tagline" lang="en" dir="ltr" aria-hidden="true">Security Equipment</span>
    }
  `,
  styles: `
    :host {
      display: inline-grid;
      width: clamp(150px, 13vw, 190px);
      max-width: 100%;
      color: #112d32;
      --go-a: #2fae94;
      --go-b: #0f6e62;
    }
    :host(.light) { color: #ffffff; --go-a: #c8f5e2; --go-b: #3cbf9f; }
    .mark { display: block; line-height: 0; }
    .mark ::ng-deep svg { display: block; width: 100%; height: auto; }
    :host(.footer) { width: 214px; gap: 10px; }
    .tagline {
      color: #a9e4ce;
      font: 600 .74rem/1.4 "Inter", sans-serif;
      letter-spacing: .3em;
      text-transform: uppercase;
      padding-left: 2px;
    }
    @media (max-width: 420px) {
      :host { width: clamp(124px, 38vw, 160px); }
    }
  `,
})
export class LogoComponent {
  @Input() variant: 'header' | 'footer' = 'header';
  @Input() tone: 'color' | 'light' = 'color';

  protected readonly svg: SafeHtml = inject(DomSanitizer).bypassSecurityTrustHtml(
    LOGO_SVG.replaceAll('{{uid}}', `jglogo${nextId++}`),
  );
}

/** Generated drawing — mark plus outlined wordmark, viewBox 447x100. */
const LOGO_SVG = `<svg viewBox="0 0 447 100" width="447" height="100" aria-hidden="true" focusable="false"><defs><linearGradient id="{{uid}}-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6fff4"/><stop offset=".42" stop-color="#93e2c8"/><stop offset=".78" stop-color="#34b096"/><stop offset="1" stop-color="#11786a"/></linearGradient><radialGradient id="{{uid}}-screen" cx=".42" cy=".36" r=".75"><stop offset="0" stop-color="#215e62"/><stop offset=".65" stop-color="#0b262b"/><stop offset="1" stop-color="#05141a"/></radialGradient><linearGradient id="{{uid}}-sweep" x1="0.4892" y1="0.1902" x2="0.1968" y2="0.4355"><stop offset="0" stop-color="#a9e4ce" stop-opacity="0"/><stop offset="1" stop-color="#a9e4ce" stop-opacity=".7"/></linearGradient><linearGradient id="{{uid}}-go" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--go-a,#c8f5e2)"/><stop offset="1" style="stop-color:var(--go-b,#3cbf9f)"/></linearGradient></defs><circle cx="50" cy="50" r="31.5" fill="url(#{{uid}}-screen)"/><g fill="none" stroke="#a9e4ce" stroke-width="1.1"><circle cx="50" cy="50" r="21.5" stroke-opacity=".24"/><circle cx="50" cy="50" r="11.5" stroke-opacity=".24"/><path d="M19 50h62M50 19v62" stroke-opacity=".12"/></g><path d="M50 50 48.92 19.02A31 31 0 0 1 19.68 43.55Z" fill="url(#{{uid}}-sweep)"/><path d="M50 50 19.68 43.55" stroke="#d6fbea" stroke-width="1.6" stroke-linecap="round" opacity=".95"/><circle cx="34.39" cy="35.95" r="6.6" fill="none" stroke="#c8f5e2" stroke-opacity=".45" stroke-width="1.2"/><circle cx="34.39" cy="35.95" r="2.9" fill="#e4fff3"/><circle cx="50" cy="50" r="3.9" fill="#ffffff"/><path d="M81.52 25.37A40 40 0 1 0 90 50H66" fill="none" stroke="url(#{{uid}}-ring)" stroke-width="12.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.36 30A40 40 0 0 1 35.02 12.91" fill="none" stroke="#ffffff" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/><path fill="currentColor" d="M134.45 73.73L134.45 73.73Q129.83 73.73 126.50 72.11Q123.17 70.49 120.66 67.52L120.66 67.52L128.32 59.93Q129.50 61.58 131.12 62.41Q132.74 63.23 134.78 63.23L134.78 63.23Q136.57 63.23 137.99 62.47Q139.40 61.71 140.23 60.23Q141.05 58.74 141.05 56.43L141.05 56.43L141.05 26.21L152.87 26.21L152.87 55.91Q152.87 61.45 150.66 65.44Q148.45 69.44 144.32 71.58Q140.20 73.73 134.45 73.73ZM169.66 73L157.58 73L175.73 26.21L187.15 26.21L205.10 73L192.76 73L189.92 64.82L172.56 64.82L169.66 73ZM175.86 55.44L186.75 55.44L181.34 39.80L175.86 55.44ZM223.60 73L211.85 73L211.85 26.21L220.37 26.21L236.27 50.30L252.18 26.21L260.69 26.21L260.69 73L249.01 73L249.01 49.04L240.10 62.44L232.45 62.44L223.60 49.04L223.60 73ZM280.06 73L267.98 73L286.13 26.21L297.55 26.21L315.50 73L303.16 73L300.32 64.82L282.96 64.82L280.06 73ZM286.26 55.44L297.15 55.44L291.74 39.80L286.26 55.44Z"/><path fill="url(#{{uid}}-go)" d="M362.02 73.73L362.02 73.73Q356.67 73.73 352.15 71.91Q347.63 70.10 344.23 66.80Q340.83 63.50 338.95 59.11Q337.07 54.72 337.07 49.57L337.07 49.57Q337.07 44.36 339.02 39.97Q340.97 35.58 344.46 32.31Q347.96 29.04 352.62 27.23Q357.27 25.41 362.55 25.41L362.55 25.41Q368.82 25.41 373.90 27.63Q378.98 29.84 382.15 33.73L382.15 33.73L374.23 41.65Q371.85 38.81 369.02 37.39Q366.18 35.97 362.42 35.97L362.42 35.97Q358.59 35.97 355.59 37.66Q352.58 39.34 350.80 42.38Q349.02 45.41 349.02 49.50Q349.02 53.60 350.70 56.70Q352.38 59.80 355.32 61.52Q358.26 63.23 362.09 63.23Q365.91 63.23 368.59 61.78Q371.26 60.33 372.71 57.56L372.71 57.56Q373.11 56.76 373.37 55.91L373.37 55.91L360.77 55.58L360.77 45.94L385.98 45.94L385.98 47.72Q385.98 56.10 382.94 61.91Q379.91 67.72 374.53 70.72Q369.15 73.73 362.02 73.73ZM417.48 73.86L417.48 73.86Q412.07 73.86 407.52 72.01Q402.96 70.16 399.57 66.86Q396.17 63.56 394.25 59.11Q392.34 54.65 392.34 49.50L392.34 49.50Q392.34 44.36 394.22 39.97Q396.10 35.58 399.47 32.28Q402.83 28.98 407.39 27.16Q411.94 25.35 417.35 25.35L417.35 25.35Q422.76 25.35 427.32 27.16Q431.87 28.98 435.24 32.28Q438.60 35.58 440.49 40Q442.37 44.42 442.37 49.57L442.37 49.57Q442.37 54.72 440.49 59.14Q438.60 63.56 435.24 66.89Q431.87 70.23 427.35 72.04Q422.83 73.86 417.48 73.86ZM417.35 63.30L417.35 63.30Q421.31 63.30 424.22 61.58Q427.12 59.87 428.70 56.76Q430.29 53.66 430.29 49.50L430.29 49.50Q430.29 46.47 429.40 43.96Q428.51 41.45 426.79 39.64Q425.07 37.82 422.70 36.83Q420.32 35.84 417.35 35.84L417.35 35.84Q413.39 35.84 410.49 37.52Q407.58 39.21 406.00 42.31Q404.42 45.41 404.42 49.50L404.42 49.50Q404.42 52.67 405.31 55.21Q406.20 57.75 407.91 59.57Q409.63 61.38 412.01 62.34Q414.38 63.30 417.35 63.30Z"/></svg>`;
