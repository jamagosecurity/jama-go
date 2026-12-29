import { Routes } from '@angular/router';
import { JOBS_BASE_PATH, JOB_KIND, JobKind } from '../../../services/job-kind';

/** MOI or Non-MOI jobs: a list, a separate page to issue or edit one, and the review-and-close page. */
export function createJobRoutes(kind: JobKind, basePath: string): Routes {
  return [
    {
      path: '',
      providers: [
        { provide: JOB_KIND, useValue: kind },
        { provide: JOBS_BASE_PATH, useValue: basePath },
      ],
      children: [
        {
          path: 'new',
          title: 'New Job — Jama Go',
          loadComponent: () => import('./job-editor.component').then((m) => m.JobEditorComponent),
        },
        ...(kind.collectionsUnderJobs
          ? [{
              path: 'collections',
              title: 'Collections — Jama Go',
              loadComponent: () => import('./collections.component').then((m) => m.CollectionsComponent),
            }]
          : []),
        {
          path: ':id/close',
          title: 'Review & Close Job — Jama Go',
          loadComponent: () => import('./job-close.component').then((m) => m.JobCloseComponent),
        },
        {
          path: ':id/edit',
          title: 'Edit Job — Jama Go',
          loadComponent: () => import('./job-editor.component').then((m) => m.JobEditorComponent),
        },
        {
          path: '',
          title: `${kind.name} Jobs — Jama Go`,
          loadComponent: () => import('./job-list.component').then((m) => m.JobListComponent),
        },
      ],
    },
  ];
}
