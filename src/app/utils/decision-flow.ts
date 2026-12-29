import { DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize } from 'rxjs';
import { getApiErrorMessage } from './api-error.util';

/**
 * Sending a quotation or drawing for approval, approving it and rejecting it with a reason: the requests,
 * the busy flag that disables the buttons, and the reject box. Create it in a field initialiser.
 */
export class DecisionFlow<T> {
  private readonly destroyRef = inject(DestroyRef);
  readonly deciding = signal(false);
  readonly rejecting = signal(false);
  readonly rejectReason = signal('');
  readonly rejectError = signal('');

  /**
   * @param noun "quotation" or "drawing", for the error messages.
   * @param applied takes the saved document and what to tell the user.
   */
  constructor(
    private readonly noun: string,
    private readonly applied: (saved: T, message: string) => void,
  ) {}

  submit(request: Observable<T>, failed: (message: string) => void): void {
    this.send(request, () => 'Sent for approval.', failed, `Unable to submit this ${this.noun}.`);
  }

  approve(request: Observable<T>, numberOf: (saved: T) => string, failed: (message: string) => void, done?: () => void): void {
    this.send(request, (saved) => `Approved. ${numberOf(saved)} is now agreed.`, failed, `Unable to approve this ${this.noun}.`, done);
  }

  openReject(): void {
    this.rejectReason.set('');
    this.rejectError.set('');
    this.rejecting.set(true);
  }

  closeReject(): void {
    this.rejecting.set(false);
  }

  onRejectReasonInput(event: Event): void {
    this.rejectReason.set((event.target as HTMLTextAreaElement).value);
    if (this.rejectError()) this.rejectError.set('');
  }

  /**
   * Rejects with the reason given. The reason is checked here so the approver is told before the round trip,
   * and again by the server, which is the check that counts — a rejection nobody explained leaves the person
   * reworking it guessing.
   */
  confirmReject(request: (reason: string) => Observable<T>, numberOf: (saved: T) => string): void {
    const reason = this.rejectReason().trim();
    if (reason.length < 5) {
      this.rejectError.set('Say what needs changing — at least a few words.');
      return;
    }
    this.rejectError.set('');
    this.send(
      request(reason),
      (saved) => `Rejected. ${numberOf(saved)} has gone back for changes.`,
      (message) => this.rejectError.set(message),
      `Unable to reject this ${this.noun}.`,
      () => this.rejecting.set(false),
    );
  }

  private send(request: Observable<T>, message: (saved: T) => string, failed: (message: string) => void, fallback: string, done?: () => void): void {
    this.deciding.set(true);
    request
      .pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.deciding.set(false)))
      .subscribe({
        next: (saved) => {
          done?.();
          this.applied(saved, message(saved));
        },
        error: (err: unknown) => failed(getApiErrorMessage(err, fallback)),
      });
  }
}
