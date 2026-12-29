import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { JobService } from './job.service';

/** Non-MOI jobs: the shared job API at its own address. */
@Injectable({ providedIn: 'root' })
export class NonMoiJobService extends JobService {
  protected readonly baseUrl = `${environment.apiUrl}/nonmoijobs`;
}
