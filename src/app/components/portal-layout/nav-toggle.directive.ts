import { Directive, computed, inject, input } from '@angular/core';
import { PortalLayout } from './portal-layout';

/** The arrow beside a sidebar group that opens or closes its sub-links: <button appNavToggle="drawings">. */
@Directive({
  selector: 'button[appNavToggle]',
  standalone: true,
  host: {
    type: 'button',
    class: 'nav-chevron',
    '[class.is-open]': 'open()',
    '[attr.aria-expanded]': 'open()',
    '(click)': 'layout.toggleGroup(group())',
  },
})
export class NavToggleDirective {
  readonly group = input.required<string>({ alias: 'appNavToggle' });
  protected readonly layout = inject(PortalLayout);
  protected readonly open = computed(() => this.layout.isOpen(this.group()));
}
