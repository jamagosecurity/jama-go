import { DecimalPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { NonMoiJob } from '../../../models/non-moi-job.model';
import { jobStatusLabel } from '../../../utils/non-moi-job-status.util';
import { getApiErrorMessage } from '../../../utils/api-error.util';
import { toSitePin } from '../../../utils/geo.util';
import { JOBS_BASE_PATH, JOB_KIND } from '../../../services/job-kind';
import { SaveNotice } from '../../../utils/save-notice';

const PAGE_SIZE = 20;

/**
 * The MOI or Non-MOI jobs admin has issued, newest first — each goes to one
 * technician, who sees it in their own portal. Laid out like the
 * price list; issuing or editing one is its own page.
 *
 * The list is small, so it is loaded once and searched and paged in the browser.
 */
type Stage = 'all' | 'todo' | 'done' | 'sent' | 'changes' | 'closed';

@Component({
  selector: 'app-job-list',
  standalone: true,
  imports: [RouterLink, DecimalPipe, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './job-list.component.html',
  styleUrl: './job-list.component.css',
})
export class JobListComponent implements OnInit {
  protected readonly kind = inject(JOB_KIND);
  private readonly service = inject(this.kind.api);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly base = inject(JOBS_BASE_PATH);
  /** Collections is one page for MOI and Non-MOI money, per portal. */
  protected readonly collectionsUrl = this.kind.collectionsUnderJobs
    ? `${this.base}/collections`
    : this.base.replace(/\/moi-jobs$/, '/collections');

  protected readonly jobs = signal<NonMoiJob[]>([]);
  protected readonly loading = signal(true);
  protected readonly listError = signal('');
  protected readonly search = signal('');
  protected readonly page = signal(1);

  protected readonly pendingDeleteId = signal<string | null>(null);
  protected readonly deletingId = signal<string | null>(null);
  private readonly notice = new SaveNotice();
  protected readonly justSavedId = this.notice.justSavedId;
  protected readonly toast = this.notice.toast;

  /** Which stage to look at. "done" is the one that needs the issuer: the technician has finished and the deal is waiting to be closed. */
  protected readonly stage = signal<Stage>('all');
  protected readonly counts = computed(() => {
    const all = this.jobs();
    return {
      all: all.length,
      todo: all.filter((j) => j.status === 'Assigned').length,
      done: all.filter((j) => j.status === 'Completed').length,
      sent: all.filter((j) => j.status === 'Sent').length,
      changes: all.filter((j) => j.status === 'ChangesRequested').length,
      closed: all.filter((j) => j.status === 'Closed').length,
    };
  });

  protected readonly statusLabel = jobStatusLabel;

  /** When the job reached the step it is on now: finished by the technician, bill sent, client answered, approved. */
  protected statusAt(job: NonMoiJob): string | null {
    switch (job.status) {
      case 'Completed': return job.completedAt;
      case 'Sent': return job.emailSentAt ?? job.whatsAppSentAt;
      case 'ChangesRequested': return job.clientRespondedAt;
      case 'Closed': return job.closedAt;
      default: return null;
    }
  }

  /** "Sara <sara@jamago.qa>" is how names are stored; on screen only the name reads well. */
  protected person(name: string | null | undefined): string {
    return (name ?? '').replace(/\s*<[^>]*>\s*$/, '').trim();
  }


  protected setStage(stage: Stage): void {
    this.stage.set(stage);
    this.page.set(1);
  }

  private readonly inStage = computed(() => {
    const stage = this.stage();
    const all = this.jobs();
    if (stage === 'todo') return all.filter((j) => j.status === 'Assigned');
    if (stage === 'done') return all.filter((j) => j.status === 'Completed');
    if (stage === 'sent') return all.filter((j) => j.status === 'Sent');
    if (stage === 'changes') return all.filter((j) => j.status === 'ChangesRequested');
    if (stage === 'closed') return all.filter((j) => j.status === 'Closed');
    return all;
  });

  protected readonly filtered = computed(() => {
    const term = this.search().trim().toLowerCase();
    if (!term) return this.inStage();
    return this.inStage().filter((j) =>
      [j.jobNumber, j.customerName, j.customerNumber, j.location, j.assignedToName, j.descriptionEn]
        .some((text) => text.toLowerCase().includes(term)),
    );
  });

  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));
  protected readonly pageItems = computed(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.filtered().slice(start, start + PAGE_SIZE);
  });
  protected readonly rangeStart = computed(() => (this.filtered().length ? (this.page() - 1) * PAGE_SIZE + 1 : 0));
  protected readonly rangeEnd = computed(() => Math.min(this.page() * PAGE_SIZE, this.filtered().length));

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.listError.set('');
    this.service
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loading.set(false)))
      .subscribe({
        next: (jobs) => {
          this.jobs.set(jobs);
          this.readSaveResult();
        },
        error: (err: unknown) => this.listError.set(getApiErrorMessage(err, 'Could not load the jobs.')),
      });
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  protected goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages()) this.page.set(page);
  }

  protected isPinned(job: NonMoiJob): boolean {
    return toSitePin(job.latitude, job.longitude) !== null;
  }

  protected askDelete(job: NonMoiJob): void {
    this.pendingDeleteId.set(job.id);
  }

  protected confirmDelete(job: NonMoiJob): void {
    this.deletingId.set(job.id);
    this.service
      .remove(job.id)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.deletingId.set(null)))
      .subscribe({
        next: () => {
          this.jobs.update((jobs) => jobs.filter((j) => j.id !== job.id));
          this.pendingDeleteId.set(null);
          this.goToPage(Math.min(this.page(), this.totalPages()));
          this.notice.show(`Deleted — ${job.jobNumber}`);
        },
        error: (err: unknown) => this.notice.show(getApiErrorMessage(err, 'Could not delete that job.'), 'bad'),
      });
  }

  protected dismissToast(): void {
    this.notice.dismiss();
  }

  private readSaveResult(): void {
    const index = this.notice.readSaveResult(this.filtered(), 'Issued');
    if (index >= 0) this.page.set(Math.floor(index / PAGE_SIZE) + 1);
  }
}
