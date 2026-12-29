import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResult, unwrapApiResult } from '../models/api-result.model';
import { JobDocument } from '../models/non-moi-job.model';
import { JobService } from './job.service';

/** MOI jobs: the shared job API, plus the files the office attaches for the technician. */
@Injectable({ providedIn: 'root' })
export class MoiJobService extends JobService {
  protected readonly baseUrl = `${environment.apiUrl}/moijobs`;

  /** Uploads one or many files for the technician in one go. Returns the raw result: files that fail come back in errors. */
  addDocuments(jobId: string, files: File[]): Observable<ApiResult<JobDocument[]>> {
    const form = new FormData();
    for (const file of files) form.append('files', file, file.name);
    return this.http.post<ApiResult<JobDocument[]>>(`${this.baseUrl}/${jobId}/documents`, form);
  }

  /** The original file (the server stores it compressed). */
  document(documentId: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/documents/${documentId}`, { responseType: 'blob' });
  }

  deleteDocument(documentId: string): Observable<boolean> {
    return this.http.delete<ApiResult<boolean>>(`${this.baseUrl}/documents/${documentId}`).pipe(map(unwrapApiResult));
  }
}
