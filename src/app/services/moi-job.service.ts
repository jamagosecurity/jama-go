import { HttpClient, HttpContext } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { SUPPRESS_FORBIDDEN_REDIRECT } from '../interceptors/auth.interceptor';
import { ApiResult, unwrapApiResult } from '../models/api-result.model';
import { AddNonMoiJobPayment, BillSendOptions, Collections, NonMoiJobPayment, ClientDecisionKind, CloseNonMoiJob, JobDocument, CompleteNonMoiJob, JobTechnician, NonMoiJob, PublicJobBill, SaveNonMoiJob } from '../models/non-moi-job.model';

/** MOI jobs: admin issues them, the assigned technician reads them. */
@Injectable({ providedIn: 'root' })
export class MoiJobService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/moijobs`;

  /** Every job — admin / maintenance.manage. */
  list(): Observable<NonMoiJob[]> {
    return this.http.get<ApiResult<NonMoiJob[]>>(this.baseUrl).pipe(map(unwrapApiResult));
  }

  /** The signed-in technician's own jobs. */
  mine(): Observable<NonMoiJob[]> {
    return this.http.get<ApiResult<NonMoiJob[]>>(`${this.baseUrl}/mine`).pipe(map(unwrapApiResult));
  }

  /** The technician finishes his own job with the issues he fixed. */
  complete(id: string, body: CompleteNonMoiJob): Observable<NonMoiJob> {
    return this.http.post<ApiResult<NonMoiJob>>(`${this.baseUrl}/${id}/complete`, body).pipe(map(unwrapApiResult));
  }

  /** The person who issued the job (or an administrator) applies a discount, sends the bill and closes the deal. */
  close(id: string, body: CloseNonMoiJob): Observable<NonMoiJob> {
    return this.http.post<ApiResult<NonMoiJob>>(`${this.baseUrl}/${id}/close`, body).pipe(map(unwrapApiResult));
  }

  /** The client's page: the bill, found by the secret token in their link. No sign-in. */
  publicBill(token: string): Observable<PublicJobBill> {
    return this.http.get<ApiResult<PublicJobBill>>(`${this.baseUrl}/public/${token}`).pipe(map(unwrapApiResult));
  }

  /** The client's answer: approve, reject or comment. No sign-in. */
  respond(token: string, decision: ClientDecisionKind, message: string | null, name: string | null): Observable<PublicJobBill> {
    return this.http
      .post<ApiResult<PublicJobBill>>(`${this.baseUrl}/public/${token}/respond`, { decision, message, name })
      .pipe(map(unwrapApiResult));
  }

  /** Jobs waiting for the signed-in person: finished ones to send, and ones the client asked to change. */
  awaitingClose(): Observable<number> {
    // A background badge: someone without job access gets a 403 here, which must not throw them off the page they are on.
    return this.http
      .get<ApiResult<number>>(`${this.baseUrl}/awaiting-close`, { context: new HttpContext().set(SUPPRESS_FORBIDDEN_REDIRECT, true) })
      .pipe(map(unwrapApiResult));
  }

  /** Which company mailboxes a bill can be sent from, and whether WhatsApp is set up on this server. */
  sendOptions(): Observable<BillSendOptions> {
    return this.http.get<ApiResult<BillSendOptions>>(`${this.baseUrl}/send-options`).pipe(map(unwrapApiResult));
  }

  /** The bill as a PDF — a preview before closing, or a copy afterwards. */
  bill(id: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${id}/bill`, { responseType: 'blob' });
  }

  /** Records money received: cash, or an online transfer with its receipt. Sent as a form so the receipt file travels with it. */
  addPayment(jobId: string, p: AddNonMoiJobPayment): Observable<NonMoiJobPayment> {
    const form = new FormData();
    form.set('method', p.method);
    form.set('amount', String(p.amount));
    form.set('receivedOn', p.receivedOn);
    if (p.collectedById) form.set('collectedById', p.collectedById);
    if (p.note) form.set('note', p.note);
    if (p.receipt) form.set('receipt', p.receipt, p.receipt.name);
    return this.http.post<ApiResult<NonMoiJobPayment>>(`${this.baseUrl}/${jobId}/payments`, form).pipe(map(unwrapApiResult));
  }

  /** Super admin only. */
  deletePayment(paymentId: string): Observable<boolean> {
    return this.http.delete<ApiResult<boolean>>(`${this.baseUrl}/payments/${paymentId}`).pipe(map(unwrapApiResult));
  }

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

  receipt(paymentId: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/payments/${paymentId}/receipt`, { responseType: 'blob' });
  }

  /** Payments received between two days (yyyy-MM-dd, both included), with cash and online totals. */
  collections(from: string, to: string): Observable<Collections> {
    return this.http.get<ApiResult<Collections>>(`${this.baseUrl}/collections`, { params: { from, to } }).pipe(map(unwrapApiResult));
  }

  /** Technicians a job can be issued to. */
  technicians(): Observable<JobTechnician[]> {
    return this.http.get<ApiResult<JobTechnician[]>>(`${this.baseUrl}/technicians`).pipe(map(unwrapApiResult));
  }

  create(job: SaveNonMoiJob): Observable<NonMoiJob> {
    return this.http.post<ApiResult<NonMoiJob>>(this.baseUrl, job).pipe(map(unwrapApiResult));
  }

  update(id: string, job: SaveNonMoiJob): Observable<NonMoiJob> {
    return this.http.put<ApiResult<NonMoiJob>>(`${this.baseUrl}/${id}`, job).pipe(map(unwrapApiResult));
  }

  remove(id: string): Observable<string> {
    return this.http.delete<ApiResult<string>>(`${this.baseUrl}/${id}`).pipe(map(unwrapApiResult));
  }
}
