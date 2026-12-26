import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { PERMISSIONS } from '../../models/auth.model';
import { SiteVisitBrief, SiteVisitKind, personName } from '../../models/site-visit.model';
import { AuthService } from '../../services/auth.service';
import { SiteVisitService } from '../../services/site-visit.service';
import { getApiErrorMessage } from '../../utils/api-error.util';
import { downloadBlob } from '../../utils/download.util';
import { SiteVisitSeenDirective } from './site-visit-media';
import { SiteVisitPhotoComponent } from './site-visit-photo';
import { SiteVisitUploads } from './site-visit-uploads';

/**
 * Site Visit Reports. A technician sees his own and starts new ones; the office (route data `office: true`)
 * sees everyone's, searches them and opens each to read it or download the PDF.
 *
 * Each card shows the first photo of the site, how far the form is (x of 7 parts), the counts, and its actions:
 * open / continue, PDF for the office, and Delete for the office or for a technician's own draft.
 */
@Component({
  selector: 'app-site-visit-list',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink, SiteVisitSeenDirective, SiteVisitPhotoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './site-visit-list.component.html',
  styleUrl: './site-visit-list.component.css',
})
export class SiteVisitListComponent implements OnInit {
  private readonly service = inject(SiteVisitService);
  protected readonly uploads = inject(SiteVisitUploads);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly office = this.route.snapshot.data['office'] === true;
  private readonly auth = inject(AuthService);
  /** The PDF is the office's; every staff member may read the reports and start their own. */
  protected readonly canManage = this.auth.isAdmin() || this.auth.can(PERMISSIONS.siteVisitManage);
  protected readonly canWork =
    this.canManage || this.auth.isTechnician() || this.auth.isStaff() || this.auth.can(PERMISSIONS.siteVisitWork);
  protected readonly base = this.router.url.split('?')[0].replace(/\/$/, '');
  protected readonly personName = personName;

  protected readonly visits = signal<SiteVisitBrief[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly search = signal('');
  protected readonly status = signal<'' | 'Draft' | 'Submitted'>('');
  /** The two tabs: surveys of existing systems, and new installations. Kept in the address (?tab=new). */
  protected readonly kind = signal<SiteVisitKind>(this.route.snapshot.queryParamMap.get('tab') === 'new' ? 'New' : 'Existing');
  protected readonly kindCounts = computed(() => ({
    existing: this.visits().filter((v) => v.kind !== 'New').length,
    new: this.visits().filter((v) => v.kind === 'New').length,
  }));
  protected readonly ofKind = computed(() => this.visits().filter((v) => (v.kind === 'New' ? 'New' : 'Existing') === this.kind()));
  /** Parts of the form: a new site has no installed items or stock. */
  protected parts(v: SiteVisitBrief): number {
    return v.kind === 'New' ? 5 : 7;
  }

  protected readonly saving = signal(false);

  /** Cards that have come into view: only those load their photo. */
  protected readonly seen = signal<ReadonlySet<string>>(new Set());
  /** The card asking "Delete …?", the one being deleted, the one making its PDF. */
  protected readonly confirming = signal<string | null>(null);
  protected readonly deleting = signal<string | null>(null);
  protected readonly makingPdf = signal<string | null>(null);
  protected readonly actionError = signal('');

  protected readonly shown = computed(() => {
    const q = this.search().trim().toLowerCase();
    const st = this.status();
    return this.ofKind().filter((v) => (!st || v.status === st) && (!q ||
      [v.number, v.customerName, v.siteAddress, v.createdByName].some((x) => x?.toLowerCase().includes(q))));
  });
  protected readonly counts = computed(() => ({
    all: this.ofKind().length,
    draft: this.ofKind().filter((v) => v.status === 'Draft').length,
    submitted: this.ofKind().filter((v) => v.status === 'Submitted').length,
  }));
  protected readonly totals = computed(() => ({
    cameras: this.ofKind().reduce((n, v) => n + v.cameras, 0),
    faulty: this.ofKind().reduce((n, v) => n + v.faulty, 0),
  }));

  ngOnInit(): void {
    this.load();
    // Photos or voice notes still on this phone from an earlier survey go now.
    this.uploads.kick();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.service.list().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (v) => this.visits.set(v),
      error: (e: unknown) => this.error.set(getApiErrorMessage(e, 'Could not load the site visits.')),
    });
  }

  protected start(): void {
    // One tap: the customer is filled in once, in step 1 of the visit itself.
    if (this.saving()) return;
    this.saving.set(true);
    this.service.create('', '', this.kind()).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (v) => void this.router.navigate([this.base, v.id]),
      error: (e: unknown) => this.error.set(getApiErrorMessage(e, 'Could not start the report.')),
    });
  }

  protected setKind(kind: SiteVisitKind): void {
    this.kind.set(kind);
    this.status.set('');
    void this.router.navigate([], { relativeTo: this.route, queryParams: { tab: kind === 'New' ? 'new' : null }, replaceUrl: true });
  }

  protected see(id: string): void {
    if (!this.seen().has(id)) this.seen.update((s) => new Set(s).add(id));
  }

  protected remove(v: SiteVisitBrief): void {
    this.deleting.set(v.id);
    this.actionError.set('');
    this.service.remove(v.id).pipe(finalize(() => this.deleting.set(null))).subscribe({
      next: () => {
        this.visits.update((list) => list.filter((x) => x.id !== v.id));
        this.uploads.discardWhere((u) => u.visitId === v.id);
        this.confirming.set(null);
      },
      error: (e: unknown) => this.actionError.set(getApiErrorMessage(e, `Could not delete ${v.number}.`)),
    });
  }

  protected pdf(v: SiteVisitBrief): void {
    this.makingPdf.set(v.id);
    this.actionError.set('');
    this.service.pdf(v.id).pipe(finalize(() => this.makingPdf.set(null))).subscribe({
      next: (b) => downloadBlob(b, `Site-Visit-Report-${v.number}.pdf`),
      error: (e: unknown) => this.actionError.set(getApiErrorMessage(e, 'Could not make the PDF.')),
    });
  }

  protected initials(display: string): string {
    const words = personName(display).split(/\s+/).filter(Boolean);
    return ((words[0]?.[0] ?? '') + (words[1]?.[0] ?? '')).toUpperCase() || '?';
  }

  /** "just now", "25 min ago", "3 h ago", "yesterday", "4 days ago", then the date. */
  protected ago(iso: string | null): string {
    if (!iso) return '';
    const t = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`).getTime();
    const mins = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins} min ago`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `${hours} h ago`;
    const days = Math.round(hours / 24);
    if (days === 1) return 'yesterday';
    if (days < 7) return `${days} days ago`;
    return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Qatar' });
  }
}
