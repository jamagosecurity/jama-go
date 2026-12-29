import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { ListFilters } from '../../../utils/paged-list';

/** The status picker, "Only mine" and Clear above the quotation and drawing lists. */
@Component({
  selector: 'app-list-filters',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './boq.css',
  host: { style: 'display: contents' },
  template: `
    <label class="boq-field">
      <span>Status</span>
      <select [formControl]="filters().status">
        <option value="">All statuses</option>
        @for (option of statuses(); track option.value) {
          <option [value]="option.value">{{ option.label }}</option>
        }
      </select>
    </label>

    <label class="boq-check">
      <input type="checkbox" [formControl]="filters().mine" />
      <span>Only mine</span>
    </label>

    @if (filters().active()) {
      <button type="button" class="btn-admin btn-admin-ghost" (click)="filters().clear()">Clear</button>
    }
  `,
})
export class ListFiltersComponent {
  readonly filters = input.required<ListFilters<string>>();
  readonly statuses = input.required<readonly { value: string; label: string }[]>();
}
