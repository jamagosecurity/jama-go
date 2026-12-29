import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PaginatedData } from '../../../models/api-result.model';
import { DRAWING_STATUSES, DrawingListItem, DrawingStatus } from '../../../models/drawing.model';
import { AuthService } from '../../../services/auth.service';
import { DrawingService } from '../../../services/drawing.service';
import { getApiErrorMessage } from '../../../utils/api-error.util';
import { drawingShareMessage, mailtoShareUrl, whatsAppShareUrl } from '../../../utils/share.util';
import { DRAWING_BASE_PATH } from './drawing-base-path';
import { ListFilters, loadListPage } from '../../../utils/paged-list';
import { ListFiltersComponent } from '../boq/list-filters.component';

const PAGE_SIZE = 20;

/** Mirrors BoqListComponent. */
@Component({
  selector: 'app-drawing-list',
  standalone: true,
  imports: [ListFiltersComponent, DatePipe, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './drawing-list.component.html',
  styleUrl: '../boq/boq.css',
})
export class DrawingListComponent implements OnInit {
  private readonly service = inject(DrawingService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);

  protected readonly basePath = inject(DRAWING_BASE_PATH);
  protected readonly statuses = DRAWING_STATUSES;

  protected readonly result = signal<PaginatedData<DrawingListItem> | null>(null);
  protected readonly loading = signal(true);
  protected readonly listError = signal('');
  private get listState() {
    return { loading: this.loading, listError: this.listError, page: this.page, result: this.result };
  }

  protected readonly busyId = signal<string | null>(null);
  protected readonly pendingDeleteId = signal<string | null>(null);

  protected readonly page = signal(1);
  /** Search, status and "only mine" — bound straight from the template. */
  protected readonly filters = new ListFilters<DrawingStatus>();

  ngOnInit(): void {
    this.load();
    this.filters.watch(this.destroyRef, () => this.resetToFirstPage());
  }

  private resetToFirstPage(): void {
    this.page.set(1);
    this.load();
  }

  protected load(): void {
    const request = this.service.list({
      pageNumber: this.page(),
      pageSize: PAGE_SIZE,
      ...this.filters.query(),
    });
    loadListPage(this.listState, request, this.destroyRef, 'Unable to load drawings.', () => this.load());
  }


  protected goToPage(page: number): void {
    const total = this.result()?.totalPages ?? 1;
    if (page < 1 || page > total || page === this.page()) return;
    this.page.set(page);
    this.load();
  }

  protected askDelete(drawing: DrawingListItem): void {
    this.pendingDeleteId.set(drawing.id);
  }

  protected cancelDelete(): void {
    this.pendingDeleteId.set(null);
  }

  protected confirmDelete(drawing: DrawingListItem): void {
    this.busyId.set(drawing.id);
    this.service.delete(drawing.id).subscribe({
      next: () => {
        this.busyId.set(null);
        this.pendingDeleteId.set(null);
        this.load();
      },
      error: (err: unknown) => {
        this.busyId.set(null);
        this.pendingDeleteId.set(null);
        this.listError.set(getApiErrorMessage(err, 'Unable to delete the drawing.'));
      },
    });
  }

  // ===== Share (super admin, approved only) =====

  /** Sending an approved document out is a decision above even an
   *  approver's grant — only the super administrator sees this. */
  protected canShare(drawing: DrawingListItem): boolean {
    return drawing.status === 'Approved' && this.auth.isSuperAdmin();
  }

  /** No single file to download-then-share here, unlike the quotation list —
   *  a drawing carries several files (native CAD plus a plotted PDF). This
   *  only opens the prefilled message; the files live in the editor. */
  protected shareWhatsApp(drawing: DrawingListItem): void {
    if (!this.canShare(drawing)) return;

    window.open(
      whatsAppShareUrl(drawing.contactNumber, drawingShareMessage(drawing)),
      '_blank',
      'noopener,noreferrer',
    );
  }

  protected shareEmail(drawing: DrawingListItem): void {
    if (!this.canShare(drawing)) return;

    window.location.href = mailtoShareUrl(
      `Drawing ${drawing.drawingNumber}${drawing.projectName ? ' — ' + drawing.projectName : ''}`,
      drawingShareMessage(drawing),
    );
  }
}
