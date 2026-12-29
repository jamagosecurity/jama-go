import { Injectable, inject } from '@angular/core';
import { JobBadgeService } from './job-badge.service';
import { MoiJobService } from './moi-job.service';

/** The red number beside "MOI Jobs". */
@Injectable({ providedIn: 'root' })
export class MoiJobBadgeService extends JobBadgeService {
  protected readonly jobs = inject(MoiJobService);
}
