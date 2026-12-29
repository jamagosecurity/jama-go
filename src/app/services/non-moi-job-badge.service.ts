import { Injectable, inject } from '@angular/core';
import { JobBadgeService } from './job-badge.service';
import { NonMoiJobService } from './non-moi-job.service';

/** The red number beside "Non-MOI Jobs". */
@Injectable({ providedIn: 'root' })
export class NonMoiJobBadgeService extends JobBadgeService {
  protected readonly jobs = inject(NonMoiJobService);
}
