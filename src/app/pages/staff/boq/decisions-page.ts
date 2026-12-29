import { DestroyRef, Directive, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { PaginatedData } from '../../../models/api-result.model';
import { getApiErrorMessage } from '../../../utils/api-error.util';

const PAGE_SIZE = 20;

export type Decision = 'Approved' | 'Rejected';

/**
 * What has been decided: the approved quotations or drawings, and the rejected ones.
 *
 * One screen with a tab rather than two sidebar entries. They answer the same question — what was decided — and
 * the only differences are the status asked for and the columns that follow from it: who decided and when, plus
 * the reason on a rejection. The tab lives in the query string, so a particular list can still be linked to and
 * the browser's back button steps between them. DecisionsFrameComponent draws the tabs, states and pager.
 */
@Directive()
export abstract class DecisionsPage<T> implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** "quotation" or "drawing". */
  abstract readonly noun: string;
  protected abstract fetch(query: { pageNumber: number; pageSize: number; status: Decision }): Observable<PaginatedData<T>>;

  /** Which tab is open, from ?status= — approved unless asked otherwise. */
  readonly status = signal<Decision>('Approved');
  readonly rejected = computed(() => this.status() === 'Rejected');

  readonly result = signal<PaginatedData<T> | null>(null);
  readonly loading = signal(true);
  readonly listError = signal('');
  readonly page = signal(1);

  readonly heading = computed(() => `${this.rejected() ? 'Rejected' : 'Approved'} ${this.noun}s`);

  readonly blurb = computed(() =>
    this.rejected()
      ? `Every ${this.noun} an approver sent back, with the reason they gave.`
      : `Every ${this.noun} that has been approved, and who approved it.`);

  ngOnInit(): void {
    // Subscribed rather than read once: switching tabs changes the query string
    // without remounting the component, and the back button has to work too.
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.status.set(params.get('status') === 'Rejected' ? 'Rejected' : 'Approved');
        this.page.set(1);
        this.load();
      });
  }

  /** Moves the tab through the URL, so the list can be linked to. */
  showTab(status: Decision): void {
    if (this.status() === status) return;

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { status },
      replaceUrl: true,
    });
  }

  load(): void {
    this.loading.set(true);
    this.listError.set('');

    this.fetch({ pageNumber: this.page(), pageSize: PAGE_SIZE, status: this.status() })
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loading.set(false)))
      .subscribe({
        next: (result) => this.result.set(result),
        error: (err: unknown) =>
          this.listError.set(getApiErrorMessage(err, `Unable to load these ${this.noun}s.`)),
      });
  }

  goToPage(page: number): void {
    this.page.set(page);
    this.load();
  }
}
