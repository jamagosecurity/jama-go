import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { BoqStatus } from '../../../../models/boq.model';
import { BoqFlow } from '../../../../models/contract.model';
import { ContractService } from '../../../../services/contract.service';
import { getApiErrorMessage } from '../../../../utils/api-error.util';
import { personName } from '../../../../utils/person-name.util';

/**
 * The quotation's document chain, across the top of the quotation: the quotation, then what was made from it — its
 * proforma invoice and its contract — joined by connectors, and a "+" that opens the Quote Action menu (Create a
 * Contract, the proforma invoice, all contracts). Creating a contract shows a success popup that offers to open it,
 * and the new Contract card slides into the chain.
 */
@Component({
  selector: 'app-quotation-flow',
  standalone: true,
  imports: [DatePipe, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './quotation-flow.component.html',
  styleUrl: './quotation-flow.component.css',
})
export class QuotationFlowComponent {
  private readonly contracts = inject(ContractService);
  private readonly router = inject(Router);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  readonly boqId = input.required<string>();
  /** Reloads the chain when the quotation is approved, rejected and so on. */
  readonly status = input.required<BoqStatus>();
  /** This portal's quotation screens — /staff/boq or /admin/boq. */
  readonly basePath = input.required<string>();

  protected readonly person = personName;
  protected readonly flow = signal<BoqFlow | null>(null);
  protected readonly menuOpen = signal(false);
  protected readonly creating = signal(false);
  protected readonly success = signal(false);
  protected readonly error = signal('');
  /** The contract card that just slid in, for its glow. */
  protected readonly justAdded = signal(false);

  private readonly yesButton = viewChild<ElementRef<HTMLButtonElement>>('yesButton');

  constructor() {
    effect(() => {
      const id = this.boqId();
      this.status();
      this.load(id);
    });
    // The popup's main button takes the focus, so Enter opens the contract.
    effect(() => {
      if (this.success()) queueMicrotask(() => this.yesButton()?.nativeElement.focus());
    });
  }

  protected contractPath(): string[] {
    return [this.basePath(), this.boqId(), 'contract'];
  }

  protected contractsPath(): string {
    return this.basePath().replace(/\/boq$/, '/contracts');
  }

  protected proformaPath(): string[] {
    return [this.basePath().replace(/\/boq$/, '/all-quotations'), this.boqId()];
  }

  protected statusLabel(status: BoqStatus): string {
    return status === 'Submitted' ? 'Waiting approval' : status;
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected createContract(): void {
    const f = this.flow();
    if (!f?.canCreateContract || this.creating()) return;
    this.creating.set(true);
    this.error.set('');
    this.contracts
      .create(f.boqId)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.creating.set(false)))
      .subscribe({
        next: () => {
          this.menuOpen.set(false);
          this.justAdded.set(true);
          this.success.set(true);
          this.load(f.boqId);
        },
        error: (err: unknown) => this.error.set(getApiErrorMessage(err, 'Could not create the contract.')),
      });
  }

  protected openContract(): void {
    this.success.set(false);
    void this.router.navigate(this.contractPath());
  }

  protected closeSuccess(): void {
    this.success.set(false);
  }

  @HostListener('document:click', ['$event'])
  protected onDocumentClick(event: MouseEvent): void {
    if (!this.menuOpen()) return;
    const menuArea = this.host.nativeElement.querySelector('.qf-plus-wrap');
    if (menuArea && !menuArea.contains(event.target as Node)) this.menuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.menuOpen.set(false);
    this.success.set(false);
  }

  private load(id: string): void {
    this.contracts
      .flow(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (f) => this.flow.set(f), error: () => this.flow.set(null) });
  }
}
