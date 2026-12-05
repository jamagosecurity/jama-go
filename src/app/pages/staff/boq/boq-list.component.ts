import { DatePipe, DecimalPipe } from '@angular/common';
import { DownloadMenuComponent } from '../../../components/download-menu/download-menu.component';
import { ExportFormat, exportExtension } from '../../../models/export-format.model';
import {
  ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, finalize, forkJoin } from 'rxjs';
import { PaginatedData } from '../../../models/api-result.model';
import { BOQ_STATUSES, BoqKind, BoqListItem, BoqStatus } from '../../../models/boq.model';
import { PdfPreviewComponent } from '../../../components/pdf-preview/pdf-preview.component';
import { PERMISSIONS } from '../../../models/auth.model';
import { AuthService } from '../../../services/auth.service';
import { BoqService } from '../../../services/boq.service';
import { getApiErrorMessage } from '../../../utils/api-error.util';
import { downloadBlob } from '../../../utils/download.util';
import { boqShareMessage, mailtoShareUrl, whatsAppShareUrl } from '../../../utils/share.util';
import { BOQ_BASE_PATH, BOQ_PROJECTS } from './boq-base-path';

const PAGE_SIZE = 20;

@Component({
  selector: 'app-boq-list',
  standalone: true,
  imports: [DatePipe, DecimalPipe, DownloadMenuComponent, PdfPreviewComponent, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './boq-list.component.html',
  styleUrl: './boq.css',
})
export class BoqListComponent implements OnInit {
  private readonly service = inject(BoqService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** The portal these screens are mounted under — see BOQ_BASE_PATH. */
  protected readonly basePath = inject(BOQ_BASE_PATH);
  /** True in the Non-MOI & Villa panel — see BOQ_PROJECTS. */
  protected readonly projects = inject(BOQ_PROJECTS);

  /** The Non-MOI / Villa tab; null is All. Only used in the projects panel. */
  protected readonly kindTab = signal<Exclude<BoqKind, 'Moi'> | null>(null);
  protected readonly kindCounts = signal<{ nonMoi: number; villa: number } | null>(null);

  protected readonly statuses = BOQ_STATUSES;
  protected readonly result = signal<PaginatedData<BoqListItem> | null>(null);
  protected readonly loading = signal(true);
  protected readonly listError = signal('');
  protected readonly busyId = signal<string | null>(null);
  /** What each download holds, shown in the download menu. */
  protected readonly downloadHints = {
    pdf: 'The quotation, ready to send',
    excel: 'Priced items only',
    word: 'The whole quotation, to edit',
  };
  protected readonly pendingDeleteId = signal<string | null>(null);

  protected readonly page = signal(1);
  protected readonly searchControl = new FormControl('', { nonNullable: true });
  protected readonly statusControl = new FormControl<BoqStatus | ''>('', { nonNullable: true });
  protected readonly mineControl = new FormControl(false, { nonNullable: true });

  /** Mirrored into signals — see the note in camera-list: a computed() reading
   *  FormControl.value never invalidates. */
  private readonly searchValue = toSignal(this.searchControl.valueChanges, { initialValue: '' });
  private readonly statusValue = toSignal(this.statusControl.valueChanges, { initialValue: '' as BoqStatus | '' });
  private readonly mineValue = toSignal(this.mineControl.valueChanges, { initialValue: false });

  protected readonly hasFilters = computed(
    () => !!this.searchValue().trim() || !!this.statusValue() || this.mineValue(),
  );

  ngOnInit(): void {
    this.load();
    // Subscribed one by one rather than in a loop: the three controls hold
    // different value types, and the union of their valueChanges has no common
    // callable subscribe signature.
    this.searchControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.resetToFirstPage());

    this.statusControl.valueChanges
      .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.resetToFirstPage());

    this.mineControl.valueChanges
      .pipe(distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.resetToFirstPage());
  }

  private resetToFirstPage(): void {
    this.page.set(1);
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.listError.set('');
    if (this.projects) this.loadKindCounts();

    this.service
      .list({
        pageNumber: this.page(),
        pageSize: PAGE_SIZE,
        search: this.searchControl.value.trim() || undefined,
        status: this.statusControl.value || undefined,
        mineOnly: this.mineControl.value || undefined,
        projects: this.projects || undefined,
        kind: this.kindTab() ?? undefined,
      })
      // Cleared in the handlers: the empty-page case starts a second request
      // from inside next(), and finalize would switch loading off mid-flight.
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) => {
          if (!page.items.length && page.pageNumber > 1) {
            this.page.set(page.pageNumber - 1);
            this.load();
            return;
          }
          this.result.set(page);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.listError.set(getApiErrorMessage(err, 'Unable to load quotations.'));
          this.loading.set(false);
        },
      });
  }

  protected setKindTab(kind: Exclude<BoqKind, 'Moi'> | null): void {
    if (this.kindTab() === kind) return;
    this.kindTab.set(kind);
    this.resetToFirstPage();
  }

  /** Tab counts: one total per type. Re-read with each load so they follow the search and filters. */
  private loadKindCounts(): void {
    const base = {
      pageNumber: 1,
      pageSize: 1,
      search: this.searchControl.value.trim() || undefined,
      status: this.statusControl.value || undefined,
      mineOnly: this.mineControl.value || undefined,
      projects: true,
    };
    forkJoin([
      this.service.list({ ...base, kind: 'NonMoi' }),
      this.service.list({ ...base, kind: 'Villa' }),
    ])
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ([nonMoi, villa]) => this.kindCounts.set({ nonMoi: nonMoi.totalCount, villa: villa.totalCount }),
        error: () => this.kindCounts.set(null),
      });
  }

  protected kindLabel(kind: BoqKind | undefined): string {
    return kind === 'Villa' ? 'Villa' : kind === 'NonMoi' ? 'Non-MOI' : '';
  }

  protected clearFilters(): void {
    this.searchControl.setValue('');
    this.statusControl.setValue('');
    this.mineControl.setValue(false);
  }

  protected goToPage(page: number): void {
    const total = this.result()?.totalPages ?? 1;
    if (page < 1 || page > total || page === this.page()) return;
    this.page.set(page);
    this.load();
  }

  /** Copying needs the same permission as building a quotation; an approver-only account cannot. */
  protected readonly canDuplicate =
    this.auth.can(PERMISSIONS.boqManage) || (this.projects && this.auth.can(PERMISSIONS.projectBoqManage));

  /** Makes a separate Draft copy of this quotation and opens it, ready to be changed. The original is left exactly as it is. */
  protected duplicate(boq: BoqListItem): void {
    this.busyId.set(boq.id);
    this.listError.set('');
    this.service
      .duplicate(boq.id)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busyId.set(null)))
      .subscribe({
        next: (copy) => void this.router.navigate([this.basePath, copy.id], { queryParams: { copiedFrom: boq.boqNumber } }),
        error: (err: unknown) => this.listError.set(getApiErrorMessage(err, 'Unable to duplicate the quotation.')),
      });
  }

  protected readonly previewBlob = signal<Blob | null>(null);
  protected readonly previewTitle = signal('');
  private previewing: BoqListItem | null = null;

  /** Shows the quotation's PDF on screen instead of saving it. */
  protected preview(boq: BoqListItem): void {
    this.busyId.set(boq.id);
    this.listError.set('');
    this.service
      .downloadPdf(boq.id)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busyId.set(null)))
      .subscribe({
        next: (blob) => {
          this.previewing = boq;
          this.previewTitle.set(`${boq.boqNumber} — preview`);
          this.previewBlob.set(blob);
        },
        error: (err: unknown) => this.listError.set(getApiErrorMessage(err, 'Unable to preview the PDF.')),
      });
  }

  protected closePreview(): void {
    this.previewBlob.set(null);
    this.previewing = null;
  }

  protected downloadPreviewed(): void {
    if (this.previewing) this.download(this.previewing);
  }

  /** PDF, Excel or Word. Word is the whole quotation like the PDF; Excel is the priced items only. */
  protected download(boq: BoqListItem, format: ExportFormat = 'pdf'): void {
    this.busyId.set(boq.id);
    this.listError.set('');
    this.service
      .downloadFile(boq.id, format)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busyId.set(null)))
      .subscribe({
        next: (blob) => downloadBlob(blob, `${boq.boqNumber}.${exportExtension(format)}`),
        error: (err: unknown) =>
          this.listError.set(getApiErrorMessage(err, 'Unable to download the quotation.')),
      });
  }

  // ===== Share (super admin, approved only) =====

  /** Sending an approved document out is a decision above even an
   *  approver's grant — only the super administrator sees this. */
  protected canShare(boq: BoqListItem): boolean {
    return boq.status === 'Approved' && this.auth.isSuperAdmin();
  }

  protected shareWhatsApp(boq: BoqListItem): void {
    if (!this.canShare(boq)) return;

    this.download(boq);
    window.open(
      whatsAppShareUrl(boq.contactNumber, boqShareMessage(boq)),
      '_blank',
      'noopener,noreferrer',
    );
  }

  protected shareEmail(boq: BoqListItem): void {
    if (!this.canShare(boq)) return;

    this.download(boq);
    window.location.href = mailtoShareUrl(
      `Quotation ${boq.boqNumber}${boq.projectName ? ' — ' + boq.projectName : ''}`,
      boqShareMessage(boq),
    );
  }

  protected askDelete(boq: BoqListItem): void {
    this.pendingDeleteId.set(boq.id);
  }

  protected cancelDelete(): void {
    this.pendingDeleteId.set(null);
  }

  protected confirmDelete(boq: BoqListItem): void {
    this.busyId.set(boq.id);
    this.service
      .delete(boq.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.busyId.set(null);
          this.pendingDeleteId.set(null);
        }),
      )
      .subscribe({
        next: () => this.load(),
        error: (err: unknown) =>
          this.listError.set(getApiErrorMessage(err, 'Unable to delete the quotation.')),
      });
  }
}
