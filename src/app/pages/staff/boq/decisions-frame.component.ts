import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DecisionsPage } from './decisions-page';

/** The Approved / Rejected tabs, the loading and empty states, the table (its head and rows projected in) and the pager. */
@Component({
  selector: 'app-decisions-frame',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './boq.css',
  host: { style: 'display: contents' },
  template: `
    <!-- The two lists as tabs, not two sidebar rows: same question, two answers. -->
    <div class="boq-tabs" role="tablist" [attr.aria-label]="'Decided ' + page.noun + 's'">
      <button type="button" class="boq-tab boq-tab--ok" role="tab"
        [class.is-active]="!page.rejected()" [attr.aria-selected]="!page.rejected()"
        (click)="page.showTab('Approved')">
        Approved
      </button>
      <button type="button" class="boq-tab boq-tab--no" role="tab"
        [class.is-active]="page.rejected()" [attr.aria-selected]="page.rejected()"
        (click)="page.showTab('Rejected')">
        Rejected
      </button>
    </div>

    @if (page.listError()) {
      <p class="admin-error" role="alert">{{ page.listError() }}</p>
    }

    <div class="admin-panel">
      @if (page.loading()) {
        <p>Loading…</p>
      } @else if (!page.result()?.items?.length) {
        <p class="boq-blank">
          {{ page.rejected() ? 'Nothing has been rejected.' : 'Nothing has been approved yet.' }}
        </p>
      } @else {
        <div class="boq-table-wrap">
          <table class="boq-table">
            <caption class="visually-hidden">{{ page.heading() }}</caption>
            <!-- The page's own head and rows. Created once by the page, so its rows read result()?.items. -->
            <ng-content />
          </table>
        </div>
      }

      @if (!page.loading() && page.result(); as result) {
        @if (result.totalPages > 1) {
          <div class="boq-pager">
            <button type="button" class="btn-admin btn-admin-ghost"
              [disabled]="result.pageNumber <= 1" (click)="page.goToPage(result.pageNumber - 1)">
              Previous
            </button>
            <span>Page {{ result.pageNumber }} of {{ result.totalPages }}</span>
            <button type="button" class="btn-admin btn-admin-ghost"
              [disabled]="result.pageNumber >= result.totalPages"
              (click)="page.goToPage(result.pageNumber + 1)">
              Next
            </button>
          </div>
        }
      }
    </div>
  `,
})
export class DecisionsFrameComponent {
  protected readonly page = inject(DecisionsPage);
}
