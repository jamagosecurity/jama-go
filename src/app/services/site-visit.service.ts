import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResult, unwrapApiResult } from '../models/api-result.model';
import {
  SiteVisit, SiteVisitBrief, SiteVisitKind, SiteVisitHeader, SiteVisitItem, SiteVisitItemSave, SiteVisitMedia, SiteVisitMediaKind,
} from '../models/site-visit.model';

/** Site Visit Reports: technicians fill them in on the phone; the office reads them and downloads the PDF. */
@Injectable({ providedIn: 'root' })
export class SiteVisitService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/sitevisits`;
  /** Photos and recordings come through the API with the sign-in header, so each is fetched once as a blob URL. */
  private readonly blobs = new Map<string, Observable<string>>();

  list(search = '', status = '', mine = false): Observable<SiteVisitBrief[]> {
    let params = new HttpParams();
    if (search.trim()) params = params.set('search', search.trim());
    if (status) params = params.set('status', status);
    if (mine) params = params.set('mine', 'true');
    return this.http.get<ApiResult<SiteVisitBrief[]>>(this.baseUrl, { params }).pipe(map(unwrapApiResult));
  }

  get(id: string): Observable<SiteVisit> {
    return this.http.get<ApiResult<SiteVisit>>(`${this.baseUrl}/${id}`).pipe(map(unwrapApiResult));
  }

  create(customerName: string, siteAddress: string, kind: SiteVisitKind = 'Existing'): Observable<SiteVisit> {
    return this.http.post<ApiResult<SiteVisit>>(this.baseUrl, { customerName, siteAddress, kind }).pipe(map(unwrapApiResult));
  }

  update(id: string, body: SiteVisitHeader): Observable<SiteVisit> {
    return this.http.put<ApiResult<SiteVisit>>(`${this.baseUrl}/${id}`, body).pipe(map(unwrapApiResult));
  }

  submit(id: string): Observable<SiteVisit> {
    return this.http.post<ApiResult<SiteVisit>>(`${this.baseUrl}/${id}/submit`, {}).pipe(map(unwrapApiResult));
  }

  reopen(id: string): Observable<SiteVisit> {
    return this.http.post<ApiResult<SiteVisit>>(`${this.baseUrl}/${id}/reopen`, {}).pipe(map(unwrapApiResult));
  }

  remove(id: string): Observable<boolean> {
    return this.http.delete<ApiResult<boolean>>(`${this.baseUrl}/${id}`).pipe(map(unwrapApiResult));
  }

  addArea(id: string, name: string): Observable<SiteVisit> {
    return this.http.post<ApiResult<SiteVisit>>(`${this.baseUrl}/${id}/areas`, { name }).pipe(map(unwrapApiResult));
  }

  renameArea(id: string, areaId: string, name: string): Observable<SiteVisit> {
    return this.http.put<ApiResult<SiteVisit>>(`${this.baseUrl}/${id}/areas/${areaId}`, { name }).pipe(map(unwrapApiResult));
  }

  removeArea(id: string, areaId: string): Observable<SiteVisit> {
    return this.http.delete<ApiResult<SiteVisit>>(`${this.baseUrl}/${id}/areas/${areaId}`).pipe(map(unwrapApiResult));
  }

  addItem(id: string, body: SiteVisitItemSave): Observable<SiteVisitItem> {
    return this.http.post<ApiResult<SiteVisitItem>>(`${this.baseUrl}/${id}/items`, body).pipe(map(unwrapApiResult));
  }

  saveItem(id: string, itemId: string, body: SiteVisitItemSave): Observable<SiteVisitItem> {
    return this.http.put<ApiResult<SiteVisitItem>>(`${this.baseUrl}/${id}/items/${itemId}`, body).pipe(map(unwrapApiResult));
  }

  /** Saves the order of one part's rows after a drag: the first id becomes row 1. */
  reorderItems(id: string, itemIds: string[]): Observable<boolean> {
    return this.http.put<ApiResult<boolean>>(`${this.baseUrl}/${id}/items/order`, { itemIds }).pipe(map(unwrapApiResult));
  }

  removeItem(id: string, itemId: string): Observable<boolean> {
    return this.http.delete<ApiResult<boolean>>(`${this.baseUrl}/${id}/items/${itemId}`).pipe(map(unwrapApiResult));
  }

  upload(id: string, file: Blob, fileName: string, kind: SiteVisitMediaKind,
    extra: { itemId?: string | null; role?: string; duration?: number; transcript?: string } = {}): Observable<SiteVisitMedia> {
    const form = new FormData();
    form.append('file', file, fileName);
    form.append('kind', kind);
    if (extra.itemId) form.append('itemId', extra.itemId);
    if (extra.role) form.append('role', extra.role);
    if (extra.duration != null) form.append('duration', String(Math.round(extra.duration)));
    if (extra.transcript) form.append('transcript', extra.transcript);
    return this.http.post<ApiResult<SiteVisitMedia>>(`${this.baseUrl}/${id}/media`, form).pipe(map(unwrapApiResult));
  }

  saveTranscript(mediaId: string, transcript: string): Observable<SiteVisitMedia> {
    return this.http.put<ApiResult<SiteVisitMedia>>(`${this.baseUrl}/media/${mediaId}`, { transcript }).pipe(map(unwrapApiResult));
  }

  /** Saves how a photo sits in its square: turned, zoomed, and which part shows. The PDF uses the same square. */
  setFrame(mediaId: string, frame: { rotation: number; zoom: number; focusX: number; focusY: number }): Observable<SiteVisitMedia> {
    return this.http.put<ApiResult<SiteVisitMedia>>(`${this.baseUrl}/media/${mediaId}/frame`, frame).pipe(map(unwrapApiResult));
  }

  /** Writes a voice note out as text on the server (again); the recording is kept. */
  transcribe(mediaId: string): Observable<SiteVisitMedia> {
    return this.http.post<ApiResult<SiteVisitMedia>>(`${this.baseUrl}/media/${mediaId}/transcribe`, {}).pipe(map(unwrapApiResult));
  }

  removeMedia(mediaId: string): Observable<boolean> {
    return this.http.delete<ApiResult<boolean>>(`${this.baseUrl}/media/${mediaId}`).pipe(map(unwrapApiResult));
  }

  /** A blob: URL for a photo or recording, fetched once per session. A failed fetch is not remembered: it loads next time. */
  mediaUrl(mediaId: string): Observable<string> {
    let url = this.blobs.get(mediaId);
    if (!url) {
      url = this.http.get(`${this.baseUrl}/media/${mediaId}`, { responseType: 'blob' }).pipe(
        map((b) => URL.createObjectURL(b)),
        catchError(() => { this.blobs.delete(mediaId); return of(''); }),
        shareReplay(1),
      );
      this.blobs.set(mediaId, url);
    }
    return url;
  }

  /** A file this phone just uploaded: show it from the phone's own copy instead of downloading it again. */
  seed(mediaId: string, file: Blob): void {
    if (!this.blobs.has(mediaId)) this.blobs.set(mediaId, of(URL.createObjectURL(file)));
  }

  /** The filled-in report as a PDF. Office only. */
  /** The report PDF; `client` gives the clean copy for the client (no staff notes). */
  pdf(id: string, client = false): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${id}/pdf${client ? '?client=true' : ''}`, { responseType: 'blob' });
  }
}
