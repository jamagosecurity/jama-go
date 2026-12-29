import { Route, Routes } from '@angular/router';
import { anyPermissionGuard, permissionGuard } from '../../guards/admin.guard';
import { PERMISSIONS } from '../../models/auth.model';
import { JOBS_BASE_PATH, MOI_JOB_KIND, NON_MOI_JOB_KIND } from '../../services/job-kind';
import { MOI_PRICE_LIST, NON_MOI_PRICE_LIST } from '../../services/price-list-kind';
import { createJobRoutes } from './jobs/jobs.routes';
import { createPriceListRoutes } from './price-list/price-list.routes';

/** Screens the admin and staff portals both mount, each under its own prefix ('admin' or 'staff'). */

/** Site Visit Reports from the technicians: every staff member reads them; the PDF and send back are office-only. */
export function createSiteVisitRoutes(siteName: string): Route {
  return {
    path: 'site-visits',
    data: { office: true },
    children: [
      { path: '', title: `Site visits — ${siteName}`, data: { office: true }, loadComponent: () => import('../site-visits/site-visit-list.component').then((m) => m.SiteVisitListComponent) },
      { path: ':id', title: `Site visit — ${siteName}`, loadComponent: () => import('../site-visits/site-visit-editor.component').then((m) => m.SiteVisitEditorComponent) },
    ],
  };
}

/** The Non-MOI and MOI price lists, the jobs priced from them, and one Collections page for the money. */
export function createServiceJobRoutes(portal: 'admin' | 'staff'): Routes {
  return [
    {
      // The Non-MOI price list every maintenance checklist is built from — the counterpart of the stock
      // inventory quotations read; only an account granted the Non-MOI grant reaches it.
      path: 'non-moi',
      canActivate: [permissionGuard(PERMISSIONS.nonMoiJobManage)],
      children: createPriceListRoutes(NON_MOI_PRICE_LIST, `/${portal}/non-moi`),
    },
    {
      // Jobs issued to a technician — the Non-MOI counterpart of an activated DIA record.
      path: 'non-moi-jobs',
      canActivate: [permissionGuard(PERMISSIONS.nonMoiJobManage)],
      children: createJobRoutes(NON_MOI_JOB_KIND, `/${portal}/non-moi-jobs`),
    },
    {
      // MOI jobs: the same flow as Non-MOI (issue, technician completes, invoice, client answer, payments),
      // with its own MOI services price list. Separate from the MOI stock inventory.
      path: 'moi-jobs',
      canActivate: [permissionGuard(PERMISSIONS.moiJobManage)],
      children: createJobRoutes(MOI_JOB_KIND, `/${portal}/moi-jobs`),
    },
    {
      path: 'moi-services',
      canActivate: [permissionGuard(PERMISSIONS.moiJobManage)],
      children: createPriceListRoutes(MOI_PRICE_LIST, `/${portal}/moi-services`),
    },
    {
      // One Collections page for MOI and Non-MOI money.
      path: 'collections',
      canActivate: [anyPermissionGuard(PERMISSIONS.nonMoiJobManage, PERMISSIONS.moiJobManage)],
      title: 'Collections — Jama Go',
      providers: [{ provide: JOBS_BASE_PATH, useValue: `/${portal}/non-moi-jobs` }],
      loadComponent: () => import('./jobs/collections.component').then((m) => m.CollectionsComponent),
    },
  ];
}
