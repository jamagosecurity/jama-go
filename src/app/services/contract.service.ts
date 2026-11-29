import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiResult, unwrapApiResult } from '../models/api-result.model';
import { BoqFlow, ContractDetail, ContractRegister } from '../models/contract.model';

/**
 * The contract register — every approved quotation and its contract, open to every office account — plus
 * "Create contract". Editing the wording stays on the quotation's contract screen (BoqService.updateContractText).
 */
@Injectable({ providedIn: 'root' })
export class ContractService {
  private readonly http = inject(HttpClient);
  private readonly contractsUrl = `${environment.apiUrl}/contracts`;
  private readonly boqsUrl = `${environment.apiUrl}/boqs`;

  list(): Observable<ContractRegister> {
    return this.http.get<ApiResult<ContractRegister>>(this.contractsUrl).pipe(map(unwrapApiResult));
  }

  get(boqId: string): Observable<ContractDetail> {
    return this.http.get<ApiResult<ContractDetail>>(`${this.contractsUrl}/${boqId}`).pipe(map(unwrapApiResult));
  }

  /** The quotation's document chain: quotation → proforma invoice → contract, and what may be done next. */
  flow(boqId: string): Observable<BoqFlow> {
    return this.http.get<ApiResult<BoqFlow>>(`${this.boqsUrl}/${boqId}/flow`).pipe(map(unwrapApiResult));
  }

  /** Makes the contract (fixing its wording) and records who made it. */
  create(boqId: string): Observable<string> {
    return this.http.post<ApiResult<string>>(`${this.boqsUrl}/${boqId}/contract`, {}).pipe(map(unwrapApiResult));
  }

  /** The contract as a PDF with the wording on screen, for Preview — nothing is saved. */
  preview(boqId: string, contractText: string): Observable<Blob> {
    return this.http.post(`${this.boqsUrl}/${boqId}/contract/preview`, { contractText }, { responseType: 'blob' });
  }

  /** The contract PDF. Once created, every office account may download it. */
  download(boqId: string): Observable<Blob> {
    return this.http.get(`${this.boqsUrl}/${boqId}/contract`, { responseType: 'blob' });
  }
}
