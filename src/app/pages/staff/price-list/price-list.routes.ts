import { Routes } from '@angular/router';
import { PRICE_LIST_BASE_PATH, PRICE_LIST_KIND, PriceListKind } from '../../../services/price-list-kind';

/** The MOI or Non-MOI price list, laid out like the stock inventory: a list, and a
 *  separate page to add or edit one service. */
export function createPriceListRoutes(kind: PriceListKind, basePath: string): Routes {
  return [
    {
      path: '',
      providers: [
        { provide: PRICE_LIST_KIND, useValue: kind },
        { provide: PRICE_LIST_BASE_PATH, useValue: basePath },
      ],
      children: [
        {
          path: 'new',
          title: 'Add Service — Jama Go',
          loadComponent: () => import('./price-list-editor.component').then((m) => m.PriceListEditorComponent),
        },
        {
          path: ':id/edit',
          title: 'Edit Service — Jama Go',
          loadComponent: () => import('./price-list-editor.component').then((m) => m.PriceListEditorComponent),
        },
        {
          path: '',
          title: `${kind.title} — Jama Go`,
          loadComponent: () => import('./price-list-list.component').then((m) => m.PriceListListComponent),
        },
      ],
    },
  ];
}
