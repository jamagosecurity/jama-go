/**
 * Camera form factors, mirroring Jama.Domain.Enums.CameraType on the API.
 *
 * The server stores and sends the enum NAME, so these strings are the wire
 * values and must match the C# member names exactly. Display copy lives in
 * Free text since the fixed form-factor list was dropped.
 */
/**
 * Camera form factor, as free text — "Dome", "Bullet PTZ", "Thermal ANPR".
 *
 * Was a fixed union mirroring an enum on the API. The list could never cover
 * what suppliers ship, so an item that fitted none of the seven had to be filed
 * under the wrong one. It reaches the BOQ exactly as typed.
 */
export type CameraType = string;

export interface CameraTypeOption {
  value: CameraType;
  label: string;
}



/** Falls back to the raw value so a type added on the API still renders. */
/** Shown as typed. Kept as a function so callers need no change. */
export function cameraTypeLabel(type: CameraType): string {
  return (type ?? '').trim();
}

/** Mirrors Jama.Domain.Enums. The server sends and accepts the enum NAME. */
export type ProductCategory =
  | 'Cctv'
  | 'Accessory'
  | 'Storage'
  | 'VmsServer'
  | 'Monitor'
  | 'Network'
  | 'PowerSupply'
  | 'Kpoi'
  | 'Anpr'
  | 'Cable'
  | 'AccessControl'
  | 'Sound'
  | 'TvSatellite'
  | 'SmartHome'
  | 'Telephone'
  | 'GateBarrier'
  | 'FireAlarm'
  | 'IntrusionAlarm'
  | 'Service';

export type UnitOfMeasurement = 'Piece' | 'Box' | 'Set' | 'Metre' | 'Roll' | 'Lot' | 'Point';

export type ItemType = 'Product' | 'Service';

export type WarrantyUnit = 'Day' | 'Month' | 'Year';

export interface Option<T> {
  value: T;
  label: string;
}

/**
 * Stock categories, named for the bill-of-quantities section each one prints in.
 *
 * The two lists are almost the same list: an item's category is what decides
 * its section, and naming them differently meant staff had to hold a
 * translation in their head — "Power supply" goes in "Rack & UPS" — and the
 * BOQ editor had to keep a mapping that could drift.
 *
 * "Almost", not exactly: Primary Storage and Failover storage are two BOQ
 * sections but one catalogue category — a failover NVR is still stock of the
 * same kind, not a different one — so this list stays one entry shorter than
 * BOQ_SECTION_TITLES. Labelled plainly rather than after either section,
 * since it feeds both.
 *
 * Order matches BOQ_SECTION_TITLES so the dropdown reads in document order.
 */
export const PRODUCT_CATEGORIES: readonly Option<ProductCategory>[] = [
  { value: 'Cctv', label: 'Main CCTV System' },
  { value: 'Accessory', label: 'Camera Accessories' },
  { value: 'Storage', label: 'Storage' },
  { value: 'VmsServer', label: 'VMS & Server' },
  { value: 'Monitor', label: 'Monitors and Work Stations' },
  { value: 'Network', label: 'Switch & Components' },
  { value: 'PowerSupply', label: 'Rack & UPS' },
  { value: 'Kpoi', label: 'Key Point of Interest Camera (KPOI)' },
  { value: 'Anpr', label: 'Automatic Number Plate Recognition (ANPR)' },
  { value: 'Cable', label: 'Passive Components & Cables' },
  { value: 'AccessControl', label: 'Access Control System' },
  { value: 'Sound', label: 'Sound System' },
  { value: 'TvSatellite', label: 'TV & Satellite' },
  { value: 'SmartHome', label: 'Smart Home' },
  { value: 'Telephone', label: 'Telephone & PBX' },
  { value: 'Service', label: 'Service' },
];

/**
 * The Non-MOI & Villa inventory, named by system (2026-12-21). Same stored values as the MOI list where the
 * kind of stock is the same, so items and quotations keep working; only the names differ.
 */
export interface CategoryGroup {
  label: string;
  options: readonly Option<ProductCategory>[];
}

/**
 * The Non-MOI & Villa inventory, grouped by system (2026-12-21). KPOI and ANPR are MOI-only and left out.
 * Same stored values as the MOI list where the stock is the same kind, so items and quotations keep working.
 */
export const PROJECT_CATEGORY_GROUPS: readonly CategoryGroup[] = [
  {
    label: 'CCTV System',
    options: [
      { value: 'Cctv', label: 'Main CCTV System' },
      { value: 'Accessory', label: 'Camera Accessories' },
      { value: 'Storage', label: 'Storage' },
      { value: 'VmsServer', label: 'VMS & Server' },
      { value: 'Monitor', label: 'Monitors and Work Stations' },
      { value: 'PowerSupply', label: 'Rack & UPS' },
      { value: 'Cable', label: 'Passive Components & Cables' },
    ],
  },
  { label: 'Networking', options: [{ value: 'Network', label: 'Main Networking System' }] },
  {
    label: 'Door & Intercom',
    options: [
      { value: 'AccessControl', label: 'Door Open & Access Control System' },
      { value: 'Telephone', label: 'Intercom & Telephone System' },
    ],
  },
  {
    label: 'Sound, TV & Smart Home',
    options: [
      { value: 'Sound', label: 'Sound System' },
      { value: 'TvSatellite', label: 'TV System' },
      { value: 'SmartHome', label: 'Smart Home Automation System' },
    ],
  },
  {
    label: 'Gates & Alarms',
    options: [
      { value: 'GateBarrier', label: 'Gate & Barrier Automation System' },
      { value: 'FireAlarm', label: 'Fire Alarm System' },
      { value: 'IntrusionAlarm', label: 'Intrusion Alarm System' },
    ],
  },
  { label: 'Service', options: [{ value: 'Service', label: 'Service' }] },
];

export const PROJECT_CATEGORIES: readonly Option<ProductCategory>[] = PROJECT_CATEGORY_GROUPS.flatMap((g) => g.options);

/** Stocked in the Non-MOI & Villa inventory only, like their quotation sections. */
export const PROJECT_ONLY_CATEGORIES: readonly ProductCategory[] = [
  'Sound', 'TvSatellite', 'SmartHome', 'Telephone', 'GateBarrier', 'FireAlarm', 'IntrusionAlarm',
];

/** The categories an inventory offers. The MOI inventory never shows the project-only ones. */
export function productCategoriesFor(catalogue: InventoryCatalogue): readonly Option<ProductCategory>[] {
  return catalogue === 'Projects'
    ? PROJECT_CATEGORIES
    : PRODUCT_CATEGORIES.filter((category) => !PROJECT_ONLY_CATEGORIES.includes(category.value));
}

/**
 * Mirrors Jama.Domain.Enums.UnitOfMeasurement.
 *
 * The value is what is stored; the label is what anyone reads. They differ for
 * the three the trade abbreviates, and the stored names stay put because they
 * are in every existing row.
 */
export const UNITS_OF_MEASUREMENT: readonly Option<UnitOfMeasurement>[] = [
  { value: 'Piece', label: 'Pcs' },
  { value: 'Box', label: 'Box' },
  { value: 'Set', label: 'Set' },
  { value: 'Metre', label: 'Mtr' },
  { value: 'Roll', label: 'Roll' },
  { value: 'Lot', label: 'Lot' },
  { value: 'Point', label: 'Per point' },
];

/**
 * The printed form of a stored unit, for screens that show a saved line rather
 * than the dropdown. Derived from the list above so the BOQ and the editor
 * cannot drift from each other — they were two separate hardcoded mappings.
 */
const UOM_LABELS: ReadonlyMap<string, string> = new Map(
  UNITS_OF_MEASUREMENT.map((option) => [option.value.toLowerCase(), option.label]),
);

export function unitLabel(uom: string): string {
  return UOM_LABELS.get(uom?.toLowerCase()) ?? uom;
}

/** Mirrors Jama.Domain.Enums.CameraResolution. */
export type CameraResolution =
  | 'Unspecified' | 'OneMp' | 'TwoMp' | 'ThreeMp' | 'FourMp'
  | 'FiveMp' | 'SixMp' | 'EightMp' | 'TwelveMp';

export const CAMERA_RESOLUTIONS: readonly Option<CameraResolution>[] = [
  { value: 'Unspecified', label: 'Not set' },
  { value: 'OneMp', label: '1 MP' },
  { value: 'TwoMp', label: '2 MP' },
  { value: 'ThreeMp', label: '3 MP' },
  { value: 'FourMp', label: '4 MP' },
  { value: 'FiveMp', label: '5 MP' },
  { value: 'SixMp', label: '6 MP' },
  { value: 'EightMp', label: '8 MP' },
  { value: 'TwelveMp', label: '12 MP' },
];

/** Typical recording bitrates, offered as a starting point. The installer can
 *  type anything — codec, frame rate and scene complexity all move it. */
export const SUGGESTED_BITRATE_MBPS: Readonly<Record<CameraResolution, number | null>> = {
  Unspecified: null,
  OneMp: 1.5,
  TwoMp: 2.5,
  ThreeMp: 3,
  FourMp: 4,
  FiveMp: 5,
  SixMp: 6,
  EightMp: 8,
  TwelveMp: 12,
};

export const ITEM_TYPES: readonly Option<ItemType>[] = [
  { value: 'Product', label: 'Product' },
  { value: 'Service', label: 'Service' },
];

export const WARRANTY_UNITS: readonly Option<WarrantyUnit>[] = [
  { value: 'Day', label: 'Day' },
  { value: 'Month', label: 'Month' },
  { value: 'Year', label: 'Year' },
];

/**
 * Tax choices. `null` is "No Taxation", which is a different thing from 0% —
 * one means the question does not apply, the other is a rate deliberately set.
 */
export const TAX_OPTIONS: readonly Option<number | null>[] = [
  { value: null, label: 'No Taxation' },
  { value: 0, label: '0%' },
  { value: 5, label: '5%' },
];

export interface CameraImage {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  sortOrder: number;
  /** Relative URL; goes straight into an img src. */
  url: string;
}

export interface CameraBrand {
  /** Canonical spelling written to the API when the tile is picked. */
  name: string;
  logo: string;
  /** Lowercase spellings that should resolve to this brand, `name` included.
   *  "UNV" is how Uniview is printed on the box, so both must match. */
  aliases: readonly string[];
}

/**
 * Brands with artwork on hand. Not a closed list — the brand field stays free
 * text, and anything not here simply renders as its name.
 */
export const CAMERA_BRANDS: readonly CameraBrand[] = [
  // The house brand first — service lines and anything Jama Go supplies itself.
  { name: 'Jama Go', logo: '/brands/jamago.webp', aliases: ['jama go', 'jamago', 'jama-go'] },

  // Then the four cameras quoted from most often. Everything after is
  // alphabetical.
  { name: 'Hikvision', logo: '/brands/hikvision.webp', aliases: ['hikvision', 'hik'] },
  { name: 'Dahua', logo: '/brands/dahua.webp', aliases: ['dahua', 'dahua technology'] },
  { name: 'Uniview', logo: '/brands/uniview.webp', aliases: ['uniview', 'unv'] },
  { name: 'Tiandy', logo: '/brands/tiandy.webp', aliases: ['tiandy'] },

  { name: 'ABB', logo: '/brands/abb.webp', aliases: ['abb'] },
  { name: 'Allied Telesis', logo: '/brands/allied-telesis.webp', aliases: ['allied telesis', 'allied-telesis', 'alliedtelesis', 'allied telesyn'] },
  { name: 'Alston', logo: '/brands/alston.webp', aliases: ['alston', 'alston systems', 'alston system'] },
  { name: 'APSYS', logo: '/brands/apsys.webp', aliases: ['apsys', 'apsys networks'] },
  { name: 'Aqara', logo: '/brands/aqara.webp', aliases: ['aqara'] },
  { name: 'Aruba', logo: '/brands/aruba.webp', aliases: ['aruba', 'aruba networks', 'hpe aruba'] },
  { name: 'ATNT', logo: '/brands/atnt.webp', aliases: ['atnt'] },
  { name: 'Axis', logo: '/brands/axis.webp', aliases: ['axis', 'axis communications'] },
  { name: 'Bolein', logo: '/brands/bolein.webp', aliases: ['bolein'] },
  { name: 'Bosch', logo: '/brands/bosch.webp', aliases: ['bosch'] },
  { name: 'Bose', logo: '/brands/bose.webp', aliases: ['bose'] },
  { name: 'Cisco', logo: '/brands/cisco.webp', aliases: ['cisco'] },
  { name: 'Dell', logo: '/brands/dell.webp', aliases: ['dell'] },
  { name: 'DSPPA', logo: '/brands/dsppa.webp', aliases: ['dsppa'] },
  { name: 'Huawei', logo: '/brands/huawei.webp', aliases: ['huawei'] },
  { name: 'Hubnetix', logo: '/brands/hubnetix.webp', aliases: ['hubnetix'] },
  { name: 'ITC', logo: '/brands/itc.webp', aliases: ['itc'] },
  { name: 'KSTAR', logo: '/brands/kstar.webp', aliases: ['kstar', 'k-star', 'k star'] },
  { name: 'LifeSmart', logo: '/brands/lifesmart.webp', aliases: ['lifesmart', 'life smart'] },
  { name: 'Loxone', logo: '/brands/loxone.webp', aliases: ['loxone'] },
  { name: 'Lutron', logo: '/brands/lutron.webp', aliases: ['lutron'] },
  { name: 'NETCON', logo: '/brands/netcon.webp', aliases: ['netcon', 'net con'] },
  { name: 'Netgear', logo: '/brands/netgear.webp', aliases: ['netgear', 'net gear'] },
  { name: 'Norden', logo: '/brands/norden.webp', aliases: ['norden'] },
  // "Orivibo" is how the artwork arrived and how it is often typed; both resolve.
  { name: 'ORVIBO', logo: '/brands/orvibo.webp', aliases: ['orvibo', 'orivibo'] },
  { name: 'Panduit', logo: '/brands/panduit.webp', aliases: ['panduit'] },
  { name: 'Pelco', logo: '/brands/pelco.webp', aliases: ['pelco'] },
  { name: 'Reolink', logo: '/brands/reolink.webp', aliases: ['reolink'] },
  { name: 'Samsung', logo: '/brands/samsung.webp', aliases: ['samsung', 'samsung electronics'] },
  { name: 'Seagate', logo: '/brands/seagate.webp', aliases: ['seagate', 'seagete'] },
  { name: 'Sonos', logo: '/brands/sonos.webp', aliases: ['sonos'] },
  { name: 'Televes', logo: '/brands/televes.webp', aliases: ['televes', 'televés'] },
  { name: 'Toshiba', logo: '/brands/toshiba.webp', aliases: ['toshiba'] },
  { name: 'TP-Link', logo: '/brands/tp-link.webp', aliases: ['tp-link', 'tplink', 'tp link'] },
  { name: 'Ultima', logo: '/brands/ultima.webp', aliases: ['ultima'] },
  // The mark reads "WD / Western Digital", and a store room writes either.
  { name: 'Western Digital', logo: '/brands/wd.webp', aliases: ['wd', 'western digital'] },
  { name: 'Wi-Tek', logo: '/brands/wi-tek.webp', aliases: ['wi-tek', 'witek', 'wi tek'] },
  { name: 'Wisenet', logo: '/brands/wisenet.webp', aliases: ['wisenet', 'hanwha', 'hanwha vision'] },
  // Filed as GIMI in the artwork, printed XGIMI on the product.
  { name: 'XGIMI', logo: '/brands/xgimi.webp', aliases: ['xgimi', 'gimi'] },
  { name: 'ZyXEL', logo: '/brands/zyxel.webp', aliases: ['zyxel', 'zy xel', 'zy-xel'] },
];

const BRAND_BY_ALIAS = new Map<string, CameraBrand>(
  CAMERA_BRANDS.flatMap((brand) =>
    [brand.name.toLowerCase(), ...brand.aliases].map((alias) => [alias, brand] as const),
  ),
);

/** The brand a free-text value refers to, or null when it is one we have no art for. */
export function matchCameraBrand(brand: string | null | undefined): CameraBrand | null {
  return BRAND_BY_ALIAS.get((brand ?? '').trim().toLowerCase()) ?? null;
}

/** Fallback mark for an unknown brand: its first two letters. */
export function brandInitials(brand: string): string {
  return brand.trim().slice(0, 2).toUpperCase() || '?';
}

export interface CameraBrandCount {
  brand: string;
  itemCount: number;
}

export interface CameraTypeCount {
  type: CameraType;
  itemCount: number;
  unitCount: number;
}

export interface CameraSummary {
  totalLines: number;
  totalUnits: number;
  brandCount: number;
  lowStockCount: number;
  /** Rate x quantity across the whole inventory, in QAR. */
  stockValue: number;
  /** Items per category (enum name). */
  categoryCounts?: Partial<Record<ProductCategory, number>> | null;
}

/** Which inventory an item lives in: the MOI one, or the Non-MOI & Villa projects one. */
export type InventoryCatalogue = 'Moi' | 'Projects';

export interface Camera {
  catalogue?: InventoryCatalogue;
  id: string;
  brand: string;
  type: CameraType;
  /** Manufacturer model number. Empty string when not recorded, never null —
   *  it forms part of the server's unique key with brand and type. */
  modelNo: string;
  itemName: string;
  category: ProductCategory;
  searchKey: string | null;
  /** The two descriptions are independent — either may be filled without the other. */
  descriptionEn: string | null;
  descriptionAr: string | null;

  supplierCost: number | null;
  margin: number | null;
  rate: number | null;
  discount: number | null;
  quantity: number;
  lowStock: number | null;
  hsnCode: string | null;
  uom: UnitOfMeasurement;
  /** null = No Taxation. */
  taxRate: number | null;
  itemType: ItemType;

  /** Recording profile — what the storage calculator sizes from. */
  resolution: CameraResolution;
  bitrateMbps: number | null;

  warrantyValue: number | null;
  warrantyUnit: WarrantyUnit | null;
  notes: string | null;

  images: CameraImage[];
  /** Server-computed: quantity has fallen to the item's own threshold. */
  isLowStock: boolean;

  createdAt: string;
  updatedAt: string | null;
}

export interface CameraListQuery {
  catalogue?: InventoryCatalogue;
  pageNumber?: number;
  pageSize?: number;
  /** Matches on brand or model number. */
  search?: string;
  type?: CameraType;
  category?: ProductCategory;
  /** Exact brand, from /brands. */
  brand?: string;
  lowStockOnly?: boolean;
}

/** Create and update take the same fields; the id travels in the URL. */
export interface SaveCameraRequest {
  /** Only read on create: an item stays in the inventory it was added to. */
  catalogue?: InventoryCatalogue;
  brand: string;
  type: CameraType;
  modelNo: string;
  itemName: string;
  category: ProductCategory;
  searchKey: string | null;
  descriptionEn: string | null;
  descriptionAr: string | null;

  supplierCost: number | null;
  margin: number | null;
  rate: number | null;
  discount: number | null;
  quantity: number;
  lowStock: number | null;
  hsnCode: string | null;
  uom: UnitOfMeasurement;
  taxRate: number | null;
  itemType: ItemType;
  resolution: CameraResolution;
  bitrateMbps: number | null;

  warrantyValue: number | null;
  warrantyUnit: WarrantyUnit | null;
  notes: string | null;
}
