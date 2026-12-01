import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { JobDocument, NonMoiJob } from '../../../models/non-moi-job.model';
import { MaintenanceIssueOption, maintenanceCategoryLabel } from '../../../models/maintenance.model';
import { MoiServicesService } from '../../../services/moi-service.service';
import { jobStatusLabel } from '../../../utils/non-moi-job-status.util';
import { MoiJobService } from '../../../services/moi-job.service';
import { getApiErrorMessage } from '../../../utils/api-error.util';
import { navigationUrl, toSitePin } from '../../../utils/geo.util';

interface Group { category: string; items: MaintenanceIssueOption[] }

/**
 * One MOI job. The technician ticks the issues he fixed from the MOI price
 * list, sets how many of each, and completes the job. The total here is only a
 * running preview — the server prices the lines itself when he completes it.
 */
import { fileBadge, fileSize, openBlob } from '../../../utils/job-file.util';

@Component({
  selector: 'app-technician-moi-job-detail',
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './technician-moi-job-detail.component.html',
  styleUrl: './technician-moi-job-detail.component.css',
})
export class TechnicianMoiJobDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly jobs = inject(MoiJobService);
  private readonly maintenance = inject(MoiServicesService);

  protected readonly job = signal<NonMoiJob | null>(null);

  // ===== Site documents the office attached (drawings, BOQ, storage calculations) =====
  protected readonly openingId = signal<string | null>(null);
  protected readonly docError = signal('');
  protected readonly fileBadge = fileBadge;
  protected readonly fileSize = fileSize;

  protected openDoc(doc: JobDocument): void {
    this.docError.set('');
    this.openingId.set(doc.id);
    // Opened synchronously from the tap, so phones do not block it as a pop-up.
    const tab = window.open('', '_blank');
    this.jobs.document(doc.id).subscribe({
      next: (blob) => {
        this.openingId.set(null);
        openBlob(blob, doc, tab);
      },
      error: () => {
        this.openingId.set(null);
        tab?.close();
        this.docError.set('Could not open the file. Check your connection and try again.');
      },
    });
  }
  protected readonly catalogue = signal<MaintenanceIssueOption[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly notes = signal('');
  /** issue id → quantity, for the ticked ones only. */
  protected readonly picked = signal<ReadonlyMap<string, number>>(new Map());

  protected readonly groups = computed<Group[]>(() => {
    const out: Group[] = [];
    for (const item of this.catalogue()) {
      const g = out.find((x) => x.category === item.category);
      if (g) g.items.push(item); else out.push({ category: item.category, items: [item] });
    }
    return out;
  });

  protected readonly total = computed(() =>
    this.catalogue().reduce((sum, i) => sum + (this.picked().get(i.id) ?? 0) * i.defaultFee, 0));
  protected readonly count = computed(() => this.picked().size);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    forkJoin({ mine: this.jobs.mine(), catalogue: this.maintenance.issueCatalogue() })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: ({ mine, catalogue }) => {
          const found = mine.find((j) => j.id === id) ?? null;
          this.job.set(found);
          this.catalogue.set(catalogue);
          if (!found) this.error.set('This job was not found, or it is not assigned to you.');
          else if (found.status === 'Assigned') this.restoreDraft(found.id);
        },
        error: (err: unknown) => this.error.set(getApiErrorMessage(err, 'Could not load the job.')),
      });
  }

  protected readonly categoryLabel = maintenanceCategoryLabel;

  protected readonly statusLabel = jobStatusLabel;

  /** "Sara <sara@jamago.qa>" is how names are stored; on screen only the name reads well. */
  protected person(name: string | null | undefined): string {
    return (name ?? '').replace(/\s*<[^>]*>\s*$/, '').trim();
  }


  protected isPicked(i: MaintenanceIssueOption): boolean { return this.picked().has(i.id); }

  protected toggle(i: MaintenanceIssueOption): void {
    this.picked.update((m) => {
      const next = new Map(m);
      if (!next.delete(i.id)) next.set(i.id, 1);
      return next;
    });
    this.saveDraft();
  }

  // What has been ticked is kept on the phone until the job is completed, so a dropped session or a reload
  // does not cost the technician their selection.
  private draftKey(id: string): string { return `jamago_moi_draft_${id}`; }

  protected saveNotes(): void { this.saveDraft(); }

  private saveDraft(): void {
    const job = this.job();
    if (!job) return;
    try {
      localStorage.setItem(this.draftKey(job.id), JSON.stringify({ picked: [...this.picked()], notes: this.notes() }));
    } catch { /* storage unavailable: the page still works */ }
  }

  private restoreDraft(id: string): void {
    try {
      const raw = localStorage.getItem(this.draftKey(id));
      if (!raw) return;
      const draft = JSON.parse(raw) as { picked?: [string, number][]; notes?: string };
      const known = new Set(this.catalogue().map((i) => i.id));
      this.picked.set(new Map((draft.picked ?? []).filter(([key]) => known.has(key))));
      this.notes.set(draft.notes ?? '');
    } catch { /* a bad draft is ignored */ }
  }

  protected complete(): void {
    const job = this.job();
    if (!job || this.saving() || !this.count()) return;
    this.saving.set(true);
    this.error.set('');
    const lines = this.catalogue()
      .filter((i) => this.picked().has(i.id))
      .map((i) => ({ category: i.category, issueType: i.issueType, quantity: this.picked().get(i.id)! }));
    this.jobs
      .complete(job.id, { lines, notes: this.notes().trim() || null })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (done) => {
          this.job.set(done);
          try { localStorage.removeItem(this.draftKey(done.id)); } catch { /* ignore */ }
        },
        error: (err: unknown) => this.error.set(getApiErrorMessage(err, 'Could not complete the job.')),
      });
  }

  protected navigateTo(job: NonMoiJob): string {
    return navigationUrl({ latitude: job.latitude, longitude: job.longitude, clientLocation: job.location });
  }
  protected isPinned(job: NonMoiJob): boolean { return toSitePin(job.latitude, job.longitude) !== null; }
}
