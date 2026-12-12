import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, Observable, Subject, catchError, debounceTime, finalize, switchMap } from 'rxjs';
import {
  ArchiveFilter,
  ArchivePage,
  ArchivedInvoiceListItem,
  ArchivedQuotationListItem,
} from '../../../models/archive.model';
import { ArchiveService } from '../../../services/archive.service';
import { getApiErrorMessage } from '../../../utils/api-error.util';

type Tab = 'invoices' | 'quotations';

/**
 * The EyeOnTask archive: the invoices and quotations from the system Jama Go used before, read-only. Two tabs, each
 * with search, status, year and order; the totals strip adds up the whole filtered set. Clicking a row opens it.
 */
@Component({
  selector: 'app-archive-list',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './archive-list.component.html',
  styleUrl: './archive.component.css',
})
export class ArchiveListComponent implements OnInit {
  private readonly api = inject(ArchiveService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly reload$ = new Subject<number>();

  protected readonly years = Array.from({ length: new Date().getFullYear() - 2021 + 1 }, (_, i) => new Date().getFullYear() - i);
  protected readonly invoiceStatuses = ['', 'Unpaid', 'Partially paid', 'Paid', 'No amount'];
  protected readonly quotationStatuses = ['', 'Sent', 'Accepted', 'Rejected'];

  protected readonly tab = signal<Tab>('invoices');
  protected readonly search = signal('');
  protected readonly status = signal('');
  protected readonly year = signal<number | null>(null);
  protected readonly oldest = signal(false);
  protected readonly invoices = signal<ArchivePage<ArchivedInvoiceListItem> | null>(null);
  protected readonly quotations = signal<ArchivePage<ArchivedQuotationListItem> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    this.tab.set(q.get('tab') === 'quotations' ? 'quotations' : 'invoices');
    this.search.set(q.get('q') ?? '');

    this.reload$
      .pipe(
        debounceTime(250),
        switchMap((page) => {
          this.loading.set(true);
          const filter: ArchiveFilter = { search: this.search(), status: this.status(), year: this.year(), oldest: this.oldest() };
          const call: Observable<unknown> =
            this.tab() === 'invoices' ? this.api.invoices(page, filter) : this.api.quotations(page, filter);
          return call.pipe(
            catchError((e) => {
              this.error.set(getApiErrorMessage(e, 'Could not load the archive.'));
              return EMPTY;
            }),
            finalize(() => this.loading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        this.error.set('');
        if (this.tab() === 'invoices') this.invoices.set(page as ArchivePage<ArchivedInvoiceListItem>);
        else this.quotations.set(page as ArchivePage<ArchivedQuotationListItem>);
      });
    this.reload$.next(1);
  }

  protected setTab(tab: Tab): void {
    if (tab === this.tab()) return;
    this.tab.set(tab);
    this.status.set('');
    this.router.navigate([], { relativeTo: this.route, queryParams: { tab: tab === 'quotations' ? 'quotations' : null }, replaceUrl: true });
    this.reload$.next(1);
  }

  protected setSearch(value: string): void {
    this.search.set(value);
    this.reload$.next(1);
  }

  protected setStatus(value: string): void {
    this.status.set(value);
    this.reload$.next(1);
  }

  protected setYear(value: string): void {
    this.year.set(value ? Number(value) : null);
    this.reload$.next(1);
  }

  protected toggleOrder(): void {
    this.oldest.update((v) => !v);
    this.reload$.next(1);
  }

  protected goTo(page: number): void {
    this.reload$.next(page);
  }

  protected statusLabel(s: string): string {
    return s || 'All';
  }
}
