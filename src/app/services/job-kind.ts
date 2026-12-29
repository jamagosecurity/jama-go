import { InjectionToken, Type } from '@angular/core';
import { Observable } from 'rxjs';
import { MaintenanceIssueOption, SaveMaintenanceCatalogueItem } from '../models/maintenance.model';
import { JobService } from './job.service';
import { MaintenanceService } from './maintenance.service';
import { MoiJobService } from './moi-job.service';
import { MoiServicesService } from './moi-service.service';
import { NonMoiJobService } from './non-moi-job.service';

/** The part of a price list a job screen uses: read it, and (Non-MOI technicians) keep it up to date. */
export interface JobPriceList {
  issueCatalogue(): Observable<MaintenanceIssueOption[]>;
  addCatalogueItem(item: SaveMaintenanceCatalogueItem): Observable<MaintenanceIssueOption>;
  updateCatalogueItem(id: string, item: SaveMaintenanceCatalogueItem): Observable<MaintenanceIssueOption>;
}

/**
 * MOI and Non-MOI jobs run the same screens; this says which one a screen is serving.
 * Each route that shows a job screen provides one as JOB_KIND.
 */
export interface JobKind {
  /** The word on every screen: "MOI" or "Non-MOI". */
  readonly name: string;
  /** The heading of the office's list of these jobs. */
  readonly listTitle: string;
  readonly api: Type<JobService>;
  /** The price list the technician ticks from and the bill is priced from. */
  readonly priceList: Type<JobPriceList>;
  /** The technician's own list of these jobs. */
  readonly technicianPath: string;
  /** Where the technician's unsaved ticks are kept on the phone, followed by the job id. */
  readonly draftKey: string;
  /** MOI: the office attaches drawings, BOQ and storage calculations for the technician. */
  readonly files: boolean;
  /** MOI: a technician only appears once "Do MOI jobs (technician)" is ticked on their staff profile. */
  readonly optInTechnicians: boolean;
  /** Non-MOI: the technician searches the whole inventory and changes prices or adds items from the job. */
  readonly inventoryTools: boolean;
  /** Non-MOI keeps its Collections page under its jobs; MOI links to the shared one beside them. */
  readonly collectionsUnderJobs: boolean;
}

export const MOI_JOB_KIND: JobKind = {
  name: 'MOI',
  listTitle: 'MOI Jobs',
  api: MoiJobService,
  priceList: MoiServicesService,
  technicianPath: '/technician/moi-jobs',
  draftKey: 'jamago_moi_draft_',
  files: true,
  optInTechnicians: true,
  inventoryTools: false,
  collectionsUnderJobs: false,
};

export const NON_MOI_JOB_KIND: JobKind = {
  name: 'Non-MOI',
  listTitle: 'Non-MOI Admin',
  api: NonMoiJobService,
  priceList: MaintenanceService,
  technicianPath: '/technician/non-moi-jobs',
  draftKey: 'jamago_nonmoi_draft_',
  files: false,
  optInTechnicians: false,
  inventoryTools: true,
  collectionsUnderJobs: true,
};

export const JOB_KIND = new InjectionToken<JobKind>('JOB_KIND');

/** Route prefix the job screens are mounted under (/admin/moi-jobs, /staff/non-moi-jobs, …) so their links stay
 *  inside the portal serving them. Same reasoning as NON_MOI_BASE_PATH for the price list. */
export const JOBS_BASE_PATH = new InjectionToken<string>('JOBS_BASE_PATH', {
  factory: () => '/admin/non-moi-jobs',
});
