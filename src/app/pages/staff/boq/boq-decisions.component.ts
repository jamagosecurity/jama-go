import { DatePipe, DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BoqListItem } from '../../../models/boq.model';
import { BoqService } from '../../../services/boq.service';
import { BOQ_BASE_PATH, BOQ_PROJECTS } from './boq-base-path';
import { DecisionsFrameComponent } from './decisions-frame.component';
import { DecisionsPage } from './decisions-page';

/**
 * What has been decided: the approved quotations, and the rejected ones — see DecisionsPage. The decision fields
 * come off the list row itself, so neither tab has to open a quotation to say who signed it off.
 */
@Component({
  selector: 'app-boq-decisions',
  standalone: true,
  imports: [DatePipe, DecimalPipe, DecisionsFrameComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './boq-decisions.component.html',
  styleUrl: './boq.css',
  providers: [{ provide: DecisionsPage, useExisting: BoqDecisionsComponent }],
})
export class BoqDecisionsComponent extends DecisionsPage<BoqListItem> {
  private readonly service = inject(BoqService);
  protected readonly basePath = inject(BOQ_BASE_PATH);
  private readonly projects = inject(BOQ_PROJECTS);
  readonly noun = 'quotation';

  protected fetch(query: { pageNumber: number; pageSize: number; status: 'Approved' | 'Rejected' }) {
    return this.service.list({ ...query, projects: this.projects || undefined });
  }
}
