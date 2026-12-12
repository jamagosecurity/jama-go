import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResult, unwrapApiResult } from '../models/api-result.model';
import {
  ArchiveFilter,
  ArchivePage,
  ArchivedInvoice,
  ArchivedInvoiceListItem,
  ArchivedQuotation,
  ArchivedQuotationListItem,
} from '../models/archive.model';

/** The EyeOnTask archive (old invoices and quotations), read-only. */
@Injectable({ providedIn: 'root' })
export class ArchiveService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/archive`;

  private params(page: number, f: ArchiveFilter, statusKey: string): Record<string, string> {
    const params: Record<string, string> = { pageNumber: String(page), pageSize: '25' };
    if (f.search.trim()) params['search'] = f.search.trim();
    if (f.status) params[statusKey] = f.status;
    if (f.year) params['year'] = String(f.year);
    if (f.oldest) params['oldest'] = 'true';
    return params;
  }

  invoices(page: number, filter: ArchiveFilter): Observable<ArchivePage<ArchivedInvoiceListItem>> {
    return this.http
      .get<ApiResult<ArchivePage<ArchivedInvoiceListItem>>>(`${this.baseUrl}/invoices`, {
        params: this.params(page, filter, 'paymentStatus'),
      })
      .pipe(map(unwrapApiResult));
  }

  invoice(id: string): Observable<ArchivedInvoice> {
    return this.http.get<ApiResult<ArchivedInvoice>>(`${this.baseUrl}/invoices/${id}`).pipe(map(unwrapApiResult));
  }

  quotations(page: number, filter: ArchiveFilter): Observable<ArchivePage<ArchivedQuotationListItem>> {
    return this.http
      .get<ApiResult<ArchivePage<ArchivedQuotationListItem>>>(`${this.baseUrl}/quotations`, {
        params: this.params(page, filter, 'status'),
      })
      .pipe(map(unwrapApiResult));
  }

  quotation(id: string): Observable<ArchivedQuotation> {
    return this.http.get<ApiResult<ArchivedQuotation>>(`${this.baseUrl}/quotations/${id}`).pipe(map(unwrapApiResult));
  }
}
