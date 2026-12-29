import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DrawingListItem } from '../../../models/drawing.model';
import { DrawingService } from '../../../services/drawing.service';
import { DecisionsFrameComponent } from '../boq/decisions-frame.component';
import { DecisionsPage } from '../boq/decisions-page';
import { DRAWING_BASE_PATH } from './drawing-base-path';

/** What has been decided: the approved drawings, and the rejected ones — see DecisionsPage. */
@Component({
  selector: 'app-drawing-decisions',
  standalone: true,
  imports: [DatePipe, DecisionsFrameComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './drawing-decisions.component.html',
  styleUrl: '../boq/boq.css',
  providers: [{ provide: DecisionsPage, useExisting: DrawingDecisionsComponent }],
})
export class DrawingDecisionsComponent extends DecisionsPage<DrawingListItem> {
  private readonly service = inject(DrawingService);
  protected readonly basePath = inject(DRAWING_BASE_PATH);
  readonly noun = 'drawing';

  protected fetch(query: { pageNumber: number; pageSize: number; status: 'Approved' | 'Rejected' }) {
    return this.service.list(query);
  }
}
