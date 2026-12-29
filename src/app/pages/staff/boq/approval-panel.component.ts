import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** What the approval panel reads off a quotation or a drawing. */
export interface ApprovalDoc {
  status: string;
  submittedAt: string | null;
  approvedByName: string | null;
  approvedAt: string | null;
  rejectedByName: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  history: { id: string; action: string; actorName: string | null; reason: string | null; at: string }[];
}

const STEP_LABELS: Record<string, string> = {
  Submitted: 'Submitted for approval',
  Revised: 'Revised after rejection',
  Amended: 'Amended after the decision',
};

/**
 * Where a quotation or drawing stands, what may be done to it next (the buttons are projected in), and how it
 * got here. Below the figures because a decision is taken after reading them, not before.
 */
@Component({
  selector: 'app-approval-panel',
  standalone: true,
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './approval-panel.component.html',
  styleUrl: './boq.css',
  host: { style: 'display: block' },
})
export class ApprovalPanelComponent {
  readonly doc = input.required<ApprovalDoc>();
  /** "quotation" or "drawing". */
  readonly noun = input.required<string>();
  /** What an approval fixes: "lines and figures", "files and details". */
  readonly fixedWhat = input.required<string>();
  /** The super administrator is editing a decided document. */
  readonly amending = input(false);
  readonly editable = input(true);

  /** How a step reads in the history. */
  protected stepLabel(action: string): string {
    return STEP_LABELS[action] ?? action;
  }
}
