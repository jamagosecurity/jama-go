import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-logo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <img
      [src]="src"
      alt="Jama Go Security Equipment"
      [class]="'brand-logo brand-logo--' + variant"
      width="1200"
      height="319"
      decoding="async"
      [attr.fetchpriority]="variant === 'header' ? 'high' : null"
      [attr.loading]="variant === 'footer' ? 'lazy' : null"
    />
  `,
})
export class LogoComponent {
  @Input() variant: 'header' | 'footer' = 'header';
  @Input() tone: 'color' | 'light' = 'color';

  get src(): string {
    // The JAMA GO network logo (option B, chosen 2026-11-30) from the brand sheet "JAMA GO LOGOS.pdf",
    // in the website's Ink + Red:
    // white lettering on dark backgrounds (footer, open phone menu), ink lettering on the white header.
    // Website only — quotations and proformas keep jamago-logo-document.png.
    if (this.variant === 'footer' || this.tone === 'light') return '/brand/jamago-logo-white.png';
    return '/brand/jamago-logo.png';
  }
}
