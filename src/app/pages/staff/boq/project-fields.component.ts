import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ControlContainer, ReactiveFormsModule } from '@angular/forms';
import { fieldErrorMessage, shouldShowError } from '../../../utils/form-validators.util';

/**
 * Project name, client, contact number and site: the first boxes of a quotation and of a drawing.
 * Bound to the form of the page it sits in, and laid out in that page's project grid.
 */
@Component({
  selector: 'app-project-fields',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  viewProviders: [{ provide: ControlContainer, useFactory: () => inject(ControlContainer, { skipSelf: true }) }],
  host: { style: 'display: contents' },
  styleUrl: './boq.css',
  template: `
    <label class="boq-field">
      <span>Project name <i aria-hidden="true">*</i></span>
      <input formControlName="projectName" maxlength="200" autocomplete="off"
        [class.is-invalid]="showError('projectName')" />
      @if (showError('projectName')) {
        <small class="field-error">{{ errorFor('projectName', 'Project name') }}</small>
      }
    </label>
    <label class="boq-field">
      <span>Client</span>
      <input formControlName="clientName" maxlength="200" autocomplete="off" />
    </label>
    <label class="boq-field">
      <span>Contact number</span>
      <input formControlName="contactNumber" maxlength="40" autocomplete="off"
        inputmode="tel" placeholder="e.g. +974 3312 3456" />
    </label>
    <label class="boq-field">
      <span>Site / location</span>
      <input formControlName="siteLocation" maxlength="200" autocomplete="off"
        placeholder="e.g. Al Waab, Doha" />
    </label>
  `,
})
export class ProjectFieldsComponent {
  private readonly container = inject(ControlContainer);

  protected showError(field: string): boolean {
    return shouldShowError(this.container.control?.get(field));
  }

  protected errorFor(field: string, label: string): string {
    return fieldErrorMessage(this.container.control?.get(field) ?? null, label);
  }
}
