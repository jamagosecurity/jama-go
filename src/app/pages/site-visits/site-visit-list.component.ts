import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { SiteVisitBrief, personName } from '../../models/site-visit.model';
import { SiteVisitService } from '../../services/site-visit.service';
import { getApiErrorMessage } from '../../utils/api-error.util';

/**
 * Site Visit Reports. A technician sees his own and starts new ones; the office (route data `office: true`)
 * sees everyone's, searches them and opens each to read it or download the PDF.
 */
@Component({
  selector: 'app-site-visit-list',
  standalone: true,
  imports: [DatePipe, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './site-visit-list.component.html',
  styleUrl: './site-visit-list.component.css',
})
export class SiteVisitListComponent implements OnInit {
  private readonly service = inject(SiteVisitService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly office = this.route.snapshot.data['office'] === true;
  protected readonly base = this.router.url.split('?')[0].replace(/\/$/, '');
  protected readonly personName = personName;

  protected readonly visits = signal<SiteVisitBrief[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly search = signal('');
  protected readonly status = signal<'' | 'Draft' | 'Submitted'>('');

  protected readonly creating = signal(false);
  protected readonly newCustomer = signal('');
  protected readonly newAddress = signal('');
  protected readonly createError = signal('');
  protected readonly saving = signal(false);

  protected readonly shown = computed(() => {
    const q = this.search().trim().toLowerCase();
    const st = this.status();
    return this.visits().filter((v) => (!st || v.status === st) && (!q ||
      [v.number, v.customerName, v.siteAddress, v.createdByName].some((x) => x?.toLowerCase().includes(q))));
  });
  protected readonly counts = computed(() => ({
    all: this.visits().length,
    draft: this.visits().filter((v) => v.status === 'Draft').length,
    submitted: this.visits().filter((v) => v.status === 'Submitted').length,
  }));

  ngOnInit(): void { this.load(); }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.service.list().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (v) => this.visits.set(v),
      error: (e: unknown) => this.error.set(getApiErrorMessage(e, 'Could not load the site visits.')),
    });
  }

  protected start(): void {
    const customer = this.newCustomer().trim();
    if (!customer) { this.createError.set('Write the customer or building name.'); return; }
    this.saving.set(true);
    this.createError.set('');
    this.service.create(customer, this.newAddress().trim()).pipe(finalize(() => this.saving.set(false))).subscribe({
      next: (v) => void this.router.navigate([this.base, v.id]),
      error: (e: unknown) => this.createError.set(getApiErrorMessage(e, 'Could not start the report.')),
    });
  }
}
