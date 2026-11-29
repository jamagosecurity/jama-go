import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { ContractChange, ContractListItem } from '../../../models/contract.model';
import { ContractService } from '../../../services/contract.service';
import { getApiErrorMessage } from '../../../utils/api-error.util';
import { downloadBlob } from '../../../utils/download.util';
import { personName } from '../../../utils/person-name.util';

type ContractFilter = 'all' | 'pending' | 'done';

/**
 * The contract register, open to every office account: every approved quotation, whether its contract is done,
 * who created it and who changed it last, and its full history. People who make contracts (quotation builders and
 * approvers) also get "Create contract" and "Edit"; everyone else reads and downloads.
 *
 * Mounted in both portals; `boqBase` (route data) is where that portal's quotation screens live, for the editor
 * link.
 */
@Component({
  selector: 'app-contracts',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contracts.component.html',
  styleUrl: './contracts.component.css',
})
export class ContractsComponent {
  private readonly api = inject(ContractService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  /** Where this portal's quotation screens live — the contract editor is `${boqBase}/:id/contract`. */
  protected readonly boqBase: string = this.route.snapshot.data['boqBase'] ?? '/staff/boq';

  protected readonly person = personName;
  protected readonly items = signal<ContractListItem[]>([]);
  protected readonly canManage = signal(false);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected readonly filter = signal<ContractFilter>('all');
  protected readonly search = signal('');
  /** The row just created (from the contract screen or this list) — highlighted once. */
  protected readonly highlight = signal<string | null>(this.route.snapshot.queryParamMap.get('created'));
  protected readonly busyId = signal<string | null>(null);
  protected readonly openHistory = signal<string | null>(null);
  protected readonly history = signal<Record<string, ContractChange[]>>({});

  protected readonly counts = computed(() => {
    const all = this.items();
    const done = all.filter((c) => c.isCreated).length;
    return { all: all.length, done, pending: all.length - done };
  });

  protected readonly visible = computed(() => {
    const term = this.search().trim().toLowerCase();
    return this.items().filter((c) => {
      if (this.filter() === 'done' && !c.isCreated) return false;
      if (this.filter() === 'pending' && c.isCreated) return false;
      if (!term) return true;
      return [c.boqNumber, c.projectName, c.clientName, c.siteLocation, c.createdByName, c.updatedByName]
        .some((v) => (v ?? '').toLowerCase().includes(term));
    });
  });

  constructor() {
    this.load();
  }

  protected setFilter(value: ContractFilter): void {
    this.filter.set(value);
  }

  protected quoteNo(c: ContractListItem): string {
    return c.revisionNumber > 0 ? `${c.boqNumber} · Rev ${c.revisionNumber}` : c.boqNumber;
  }

  protected download(c: ContractListItem): void {
    if (this.busyId()) return;
    this.busyId.set(c.boqId);
    this.error.set('');
    this.api
      .download(c.boqId)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busyId.set(null)))
      .subscribe({
        next: (blob) => downloadBlob(blob, `${c.boqNumber} Contract.pdf`),
        error: (err: unknown) => this.error.set(getApiErrorMessage(err, 'Could not download the contract.')),
      });
  }

  protected create(c: ContractListItem): void {
    if (this.busyId()) return;
    this.busyId.set(c.boqId);
    this.error.set('');
    this.notice.set('');
    this.api
      .create(c.boqId)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busyId.set(null)))
      .subscribe({
        next: () => {
          this.notice.set(`Contract created for ${c.boqNumber}.`);
          this.highlight.set(c.boqId);
          this.history.update((h) => {
            const { [c.boqId]: _gone, ...rest } = h;
            return rest;
          });
          this.load();
        },
        error: (err: unknown) => this.error.set(getApiErrorMessage(err, 'Could not create the contract.')),
      });
  }

  protected toggleHistory(c: ContractListItem): void {
    if (this.openHistory() === c.boqId) {
      this.openHistory.set(null);
      return;
    }
    this.openHistory.set(c.boqId);
    if (this.history()[c.boqId]) return;
    this.api
      .get(c.boqId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detail) => this.history.update((h) => ({ ...h, [c.boqId]: detail.history })),
        error: (err: unknown) => this.error.set(getApiErrorMessage(err, 'Could not load the history.')),
      });
  }

  private load(): void {
    this.loading.set(true);
    this.api
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.loading.set(false)))
      .subscribe({
        next: (register) => {
          this.items.set(register.items);
          this.canManage.set(register.canManage);
        },
        error: (err: unknown) => this.error.set(getApiErrorMessage(err, 'Could not load the contracts.')),
      });
  }
}
