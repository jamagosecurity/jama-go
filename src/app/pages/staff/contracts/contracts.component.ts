import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { PdfPreviewComponent } from '../../../components/pdf-preview/pdf-preview.component';
import { ContractChange, ContractListItem } from '../../../models/contract.model';
import { ContractService } from '../../../services/contract.service';
import { getApiErrorMessage } from '../../../utils/api-error.util';
import { downloadBlob } from '../../../utils/download.util';
import { personName } from '../../../utils/person-name.util';

type ContractFilter = 'all' | 'month' | 'changed';

/**
 * The contract register, open to every office account: every contract that has been created (from the quotation's
 * "+" → Create a Contract), who created it and who changed it last, and its full history. Everyone can preview and
 * download; people who make contracts also get "Edit". Approved quotations without a contract are not listed.
 *
 * Mounted in both portals; `boqBase` (route data) is where that portal's quotation screens live, for the editor
 * link.
 */
@Component({
  selector: 'app-contracts',
  standalone: true,
  imports: [DatePipe, DecimalPipe, FormsModule, PdfPreviewComponent, RouterLink],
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
  /** The contract open in the preview window. */
  protected readonly preview = signal<{ blob: Blob; item: ContractListItem } | null>(null);
  protected readonly openHistory = signal<string | null>(null);
  protected readonly history = signal<Record<string, ContractChange[]>>({});

  protected readonly counts = computed(() => {
    const all = this.items();
    return {
      all: all.length,
      month: all.filter((c) => this.createdThisMonth(c)).length,
      changed: all.filter((c) => !!c.updatedByName).length,
    };
  });

  protected readonly visible = computed(() => {
    const term = this.search().trim().toLowerCase();
    return this.items().filter((c) => {
      if (this.filter() === 'month' && !this.createdThisMonth(c)) return false;
      if (this.filter() === 'changed' && !c.updatedByName) return false;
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

  protected openPreview(c: ContractListItem): void {
    if (this.busyId()) return;
    this.busyId.set(c.boqId);
    this.error.set('');
    this.api
      .download(c.boqId)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busyId.set(null)))
      .subscribe({
        next: (blob) => this.preview.set({ blob, item: c }),
        error: (err: unknown) => this.error.set(getApiErrorMessage(err, 'Could not open the contract.')),
      });
  }

  protected downloadPreview(): void {
    const p = this.preview();
    if (p) downloadBlob(p.blob, `${p.item.boqNumber} Contract.pdf`);
  }

  private createdThisMonth(c: ContractListItem): boolean {
    if (!c.createdAt) return false;
    const d = new Date(c.createdAt), now = new Date();
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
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
