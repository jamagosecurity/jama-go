import { InjectionToken, Type } from '@angular/core';
import { PERMISSIONS } from '../models/auth.model';
import { MAINTENANCE_CATEGORIES, MaintenanceCategory, maintenanceCategoryLabel, maintenanceCategoryOptions } from '../models/maintenance.model';
import { moiCategoryLabel, moiCategoryOptions } from '../models/moi-service.model';
import { MaintenanceService } from './maintenance.service';
import { MoiServicesService } from './moi-service.service';

type CategoryOption = { value: MaintenanceCategory; label: string };

/**
 * The MOI services list and the Non-MOI inventory run the same screens; this says which one a screen is serving.
 * Each price-list route provides one as PRICE_LIST_KIND.
 */
export interface PriceListKind {
  /** Both services have the same price-list methods; MaintenanceService also runs the maintenance tickets. */
  readonly api: Type<MoiServicesService | MaintenanceService>;
  /** "MOI" or "Non-MOI". */
  readonly name: string;
  /** The page's kicker and tab title. */
  readonly title: string;
  /** The list's heading. */
  readonly heading: string;
  /** One entry, as the editor's heading names it. */
  readonly itemNoun: string;
  readonly categoryLabel: (category: MaintenanceCategory) => string;
  readonly categoryOptions: (listed?: Iterable<MaintenanceCategory>) => CategoryOption[];
  /** Built-in categories that cannot be renamed or deleted. MOI has none: the team creates every one. */
  readonly fixedCategories: readonly CategoryOption[];
  /** The category a new entry starts in; empty when there are no built-ins. */
  readonly defaultCategory: MaintenanceCategory;
  /** Who may delete entries, pictures and categories; null when everyone who can open the list may. */
  readonly deletePermission: string | null;
  /** Non-MOI: technicians change it too, so each entry shows who added it and who last changed its price. */
  readonly showsWho: boolean;
}

export const MOI_PRICE_LIST: PriceListKind = {
  api: MoiServicesService,
  name: 'MOI',
  title: 'MOI Services',
  heading: 'MOI Services',
  itemNoun: 'MOI service',
  categoryLabel: moiCategoryLabel,
  categoryOptions: moiCategoryOptions,
  fixedCategories: [],
  defaultCategory: '',
  deletePermission: null,
  showsWho: false,
};

export const NON_MOI_PRICE_LIST: PriceListKind = {
  api: MaintenanceService,
  name: 'Non-MOI',
  title: 'Non-MOI Inventory',
  heading: 'Services',
  itemNoun: 'service',
  categoryLabel: maintenanceCategoryLabel,
  categoryOptions: maintenanceCategoryOptions,
  fixedCategories: MAINTENANCE_CATEGORIES,
  defaultCategory: 'PowerService',
  deletePermission: PERMISSIONS.nonMoiJobManage,
  showsWho: true,
};

export const PRICE_LIST_KIND = new InjectionToken<PriceListKind>('PRICE_LIST_KIND');

/** Route prefix the price-list screens are mounted under (/admin/non-moi, /technician/non-moi, /staff/moi-services, …)
 *  so their links stay inside the portal serving them. Same reasoning as CAMERAS_BASE_PATH for the stock inventory. */
export const PRICE_LIST_BASE_PATH = new InjectionToken<string>('PRICE_LIST_BASE_PATH', {
  factory: () => '/admin/non-moi',
});
