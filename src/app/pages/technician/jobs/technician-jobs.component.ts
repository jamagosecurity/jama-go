import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { NonMoiJob } from '../../../models/non-moi-job.model';
import { jobStatusLabel } from '../../../utils/non-moi-job-status.util';
import { JOB_KIND } from '../../../services/job-kind';
import { getApiErrorMessage } from '../../../utils/api-error.util';
import { navigationUrl, toSitePin } from '../../../utils/geo.util';

/**
 * The MOI or Non-MOI jobs admin has issued to the signed-in technician — the
 * counterpart of the DIA list, but only their own. Each card carries the
 * customer, what to do (in English and Arabic) and a Navigate button that routes
 * to the pin, or searches the address when the job has none.
 */
/** Soonest visit first; jobs without a visit time go last. */
function byVisit(a: NonMoiJob, b: NonMoiJob): number {
  return (a.scheduledAt ? Date.parse(a.scheduledAt) : Infinity) - (b.scheduledAt ? Date.parse(b.scheduledAt) : Infinity);
}

@Component({
  selector: 'app-technician-jobs',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './technician-jobs.component.html',
  styleUrl: './technician-jobs.component.css',
})
export class TechnicianJobsComponent implements OnInit {
  protected readonly kind = inject(JOB_KIND);
  private readonly service = inject(this.kind.api);

  protected readonly jobs = signal<NonMoiJob[]>([]);
  /** Two lists, so what still needs doing is never mixed in with what is finished. */
  protected readonly groups = computed(() => {
    const all = this.jobs();
    return [
      { key: 'todo', title: 'To do', empty: 'Nothing left to do — all your jobs are completed.', jobs: all.filter((j) => j.status === 'Assigned').sort(byVisit) },
      { key: 'done', title: 'Completed', empty: '', jobs: all.filter((j) => j.status !== 'Assigned') },
    ].filter((g) => g.jobs.length || g.key === 'todo');
  });

  protected readonly statusLabel = jobStatusLabel;
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.service
      .mine()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (jobs) => this.jobs.set(jobs),
        error: (err: unknown) => this.error.set(getApiErrorMessage(err, 'Could not load your jobs.')),
      });
  }

  protected navigateTo(job: NonMoiJob): string {
    return navigationUrl({ latitude: job.latitude, longitude: job.longitude, clientLocation: job.location });
  }

  protected isPinned(job: NonMoiJob): boolean {
    return toSitePin(job.latitude, job.longitude) !== null;
  }

  /** A tel: link so the customer can be rung with one tap from the card. */
  protected callTo(job: NonMoiJob): string {
    return `tel:${job.customerNumber.replace(/[^\d+]/g, '')}`;
  }
}
