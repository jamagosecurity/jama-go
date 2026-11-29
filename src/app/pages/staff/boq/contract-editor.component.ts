import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, finalize, of, switchMap, tap } from 'rxjs';
import { PdfPreviewComponent } from '../../../components/pdf-preview/pdf-preview.component';
import { Boq } from '../../../models/boq.model';
import { ContractDetail } from '../../../models/contract.model';
import { BoqService } from '../../../services/boq.service';
import { ContractService } from '../../../services/contract.service';
import { downloadBlob } from '../../../utils/download.util';
import { getApiErrorMessage } from '../../../utils/api-error.util';
import { personName } from '../../../utils/person-name.util';
import { BOQ_BASE_PATH } from './boq-base-path';

/**
 * The signed contract for one approved quotation — the full Arabic
 * supply-and-installation wording, pre-filled from the quotation's own
 * figures (client, site, grand total, revision number) and editable before
 * download, the same way the quotation's own Terms & Conditions page is.
 *
 * Saving is separate from amending the quotation itself: the priced lines
 * are closed once approved and changing them needs boq.amend and a reason
 * (see UpdateBoqCommandHandler); the contract's paperwork wording is not a
 * change to what was agreed on, so anyone who can build or approve
 * quotations can fill it in without that heavier flow.
 *
 * The contract register: until "Create contract" is pressed the contract is not done; creating it (or the first
 * save) records who made it, and every later save records who changed it. The register itself, open to every
 * office account, is ContractsComponent.
 */
@Component({
  selector: 'app-contract-editor',
  standalone: true,
  imports: [DatePipe, PdfPreviewComponent, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contract-editor.component.html',
  styleUrl: './contract-editor.component.css',
})
export class ContractEditorComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(BoqService);
  private readonly contracts = inject(ContractService);
  private readonly formBuilder = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);

  /** Portal this screen is mounted under — see BOQ_BASE_PATH. */
  protected readonly basePath = inject(BOQ_BASE_PATH);

  /** This portal's contract register — /staff/contracts or /admin/contracts. */
  protected readonly contractsPath = this.basePath.replace(/\/boq$/, '/contracts');

  private readonly boqId = this.route.snapshot.paramMap.get('id')!;

  protected readonly person = personName;
  protected readonly boq = signal<Boq | null>(null);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly downloading = signal(false);
  /** The contract on screen as a PDF, while the preview window is open. */
  protected readonly previewBlob = signal<Blob | null>(null);
  protected readonly previewing = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  /** Who created and changed this contract, and its history — null until loaded (approved quotations only). */
  protected readonly detail = signal<ContractDetail | null>(null);
  protected readonly isCreated = computed(() => this.detail()?.contract.isCreated ?? false);

  protected readonly form = this.formBuilder.nonNullable.group({
    contractText: [''],
  });

  /** Same two conventions ContractPdfGenerator reads: a line starting
   *  "البند" prints bold as a clause heading, one starting "- " prints as a
   *  bulleted point, everything else is a plain paragraph. Live, so staff
   *  can see how a line will be read the moment they type it rather than
   *  guessing and finding out only in the downloaded PDF. */
  private readonly contractTextValue = toSignal(this.form.controls.contractText.valueChanges, {
    initialValue: '',
  });

  protected readonly detectedHeadings = computed(() =>
    ContractEditorComponent.detectHeadings(this.contractTextValue()),
  );

  private static readonly ClauseHeading = /^البند\s+\S/;

  private static detectHeadings(text: string): string[] {
    return text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => ContractEditorComponent.ClauseHeading.test(line));
  }

  constructor() {
    this.service
      .getById(this.boqId)
      .pipe(
        tap((boq) => {
          this.boq.set(boq);
          if (boq.status === 'Approved') this.loadDetail();
        }),
        switchMap((boq) => {
          // A saved edit wins outright. Only once nothing has ever been
          // saved does the screen need the default fetched — asking for it
          // on an unapproved quotation would just 400.
          if (boq.contractText) {
            this.form.controls.contractText.setValue(boq.contractText);
            return of(null);
          }
          if (boq.status !== 'Approved') return of(null);

          return this.service.getDefaultContractText(boq.id).pipe(
            tap((text) => this.form.controls.contractText.setValue(text)),
            catchError((err: unknown) => {
              this.error.set(getApiErrorMessage(err, 'Could not load the default contract text.'));
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        error: (err: unknown) =>
          this.error.set(getApiErrorMessage(err, 'Could not load this quotation.')),
      });
  }

  protected save(): void {
    if (this.saving()) return;

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    this.service
      .updateContractText(this.boqId, this.form.controls.contractText.value)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => {
          this.notice.set('Contract saved — your change is recorded in the contract history.');
          this.loadDetail();
        },
        error: (err: unknown) =>
          this.error.set(getApiErrorMessage(err, 'Could not save the contract.')),
      });
  }

  /** "Create contract": saves the wording on screen, which creates the contract and records who made it, then
   *  opens the contract register with this contract highlighted. */
  protected create(): void {
    if (this.saving()) return;

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');

    this.service
      .updateContractText(this.boqId, this.form.controls.contractText.value)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => void this.router.navigate([this.contractsPath], { queryParams: { created: this.boqId } }),
        error: (err: unknown) =>
          this.error.set(getApiErrorMessage(err, 'Could not create the contract.')),
      });
  }

  private loadDetail(): void {
    this.contracts
      .get(this.boqId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (detail) => this.detail.set(detail), error: () => this.detail.set(null) });
  }

  /** Downloads whatever would print right now — the saved text if Save was
   *  ever pressed, otherwise the same default shown in the box, so a staff
   *  member who only wants to glance at the PDF need not save first. */
  protected download(): void {
    if (this.downloading()) return;

    this.downloading.set(true);
    this.error.set('');

    const boq = this.boq();
    this.service
      .downloadContract(this.boqId)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.downloading.set(false)))
      .subscribe({
        next: (blob) => downloadBlob(blob, `${boq?.boqNumber ?? 'Quotation'} Contract.pdf`),
        error: (err: unknown) =>
          this.error.set(getApiErrorMessage(err, 'Could not download the contract.')),
      });
  }

  /** Contracts live in their own register now, not inside the quotation. */
  /** Shows the contract exactly as it would print with the wording on screen — saved or not. */
  protected preview(): void {
    if (this.previewing()) return;
    this.previewing.set(true);
    this.error.set('');
    this.contracts
      .preview(this.boqId, this.form.controls.contractText.value)
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.previewing.set(false)))
      .subscribe({
        next: (blob) => this.previewBlob.set(blob),
        error: (err: unknown) => this.error.set(getApiErrorMessage(err, 'Could not preview the contract.')),
      });
  }

  protected closePreview(): void {
    this.previewBlob.set(null);
  }

  /** Download from the preview window saves exactly what was previewed. */
  protected downloadPreview(): void {
    const blob = this.previewBlob();
    if (blob) downloadBlob(blob, `${this.boq()?.boqNumber ?? 'Quotation'} Contract.pdf`);
  }

  protected back(): void {
    void this.router.navigate([this.contractsPath]);
  }
}
