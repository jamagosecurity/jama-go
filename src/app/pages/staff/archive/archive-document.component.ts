import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EMPTY, Observable, catchError, finalize, map, switchMap } from 'rxjs';
import { ArchivedInvoice, ArchivedQuotation } from '../../../models/archive.model';
import { ArchiveService } from '../../../services/archive.service';
import { getApiErrorMessage } from '../../../utils/api-error.util';

/** One archived EyeOnTask invoice or quotation (route data "kind"), laid out like our own documents. Read-only. */
@Component({
  selector: 'app-archive-document',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './archive-document.component.html',
  styleUrl: './archive.component.css',
})
export class ArchiveDocumentComponent implements OnInit {
  private readonly api = inject(ArchiveService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly kind = signal<'invoice' | 'quotation'>('invoice');
  protected readonly invoice = signal<ArchivedInvoice | null>(null);
  protected readonly quotation = signal<ArchivedQuotation | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.kind.set(this.route.snapshot.data['kind'] === 'quotation' ? 'quotation' : 'invoice');
    this.route.paramMap
      .pipe(
        map((p) => p.get('id') ?? ''),
        switchMap((id) => {
          this.loading.set(true);
          const call: Observable<unknown> = this.kind() === 'invoice' ? this.api.invoice(id) : this.api.quotation(id);
          return call.pipe(
            catchError((e) => {
              this.error.set(getApiErrorMessage(e, 'Could not open this document.'));
              return EMPTY;
            }),
            finalize(() => this.loading.set(false)),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((doc) => {
        this.error.set('');
        if (this.kind() === 'invoice') this.invoice.set(doc as ArchivedInvoice);
        else this.quotation.set(doc as ArchivedQuotation);
      });
  }

  /** Back to the list, on the same tab. */
  protected backQuery(): Record<string, string> | null {
    return this.kind() === 'quotation' ? { tab: 'quotations' } : null;
  }
}
