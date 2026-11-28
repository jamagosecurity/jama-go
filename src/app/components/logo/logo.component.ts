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
      width="720"
      height="215"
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
    if (this.variant === 'footer') return '/JamaGoLogo-sm.png';
    // The original brand logo (sky blue + orange), the same as on quotations and proformas. It reads well
    // on both the white bar and the dark hero, so both tones use it.
    return '/JamaGoLogo-trim.png';
  }
}
