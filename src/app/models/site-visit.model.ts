/** Site Visit Report: the technician's survey of an existing CCTV system, floor by floor. */

export type SiteVisitStatus = 'Draft' | 'Submitted';
export type SiteVisitSection = 'Camera' | 'Equipment' | 'Stock' | 'Material' | 'Manpower';
export type SiteVisitMediaKind = 'Photo' | 'Voice' | 'Signature';

export const CAMERA_KINDS = ['Dome', 'Bullet', 'PTZ', 'Turret', 'Fisheye', 'Box'] as const;
export const CONDITIONS = ['Good', 'Fair', 'Faulty'] as const;

/** Floors and places a Qatar building usually has, offered as one-tap chips. */
export const FLOOR_SUGGESTIONS = [
  'Basement 3', 'Basement 2', 'Basement 1', 'Ground floor', 'Mezzanine', 'Podium', '1st floor', '2nd floor', '3rd floor',
  '4th floor', '5th floor', '6th floor', '7th floor', '8th floor', 'Terrace / Roof', 'Parking', 'Outdoor / Perimeter',
  'Gate / Guard room', 'Lift lobby / Core', 'Server / CCTV room',
];

export interface SiteVisitNote { text: string; done: boolean; }

export interface SiteVisitMedia {
  id: string;
  itemId: string | null;
  kind: SiteVisitMediaKind;
  role: string | null;
  contentType: string;
  size: number;
  durationSeconds: number | null;
  transcript: string | null;
  /** The server writing the recording out: Pending, then Done or Failed. Null when typed by hand. */
  transcriptStatus: 'Pending' | 'Done' | 'Failed' | null;
  createdAt: string;
  createdByName: string;
  /** How a photo sits in its square (screen and PDF), set with Adjust: turned 0/90/180/270, zoom 1–4, centre point 0–1. */
  rotation: number;
  zoom: number;
  focusX: number;
  focusY: number;
}

export interface SiteVisitArea { id: string; name: string; sortOrder: number; }

export interface SiteVisitItem {
  id: string;
  section: SiteVisitSection;
  areaId: string | null;
  name: string | null;
  kind: string | null;
  condition: string | null;
  brandModel: string | null;
  spec: string | null;
  quantity: number | null;
  days: number | null;
  storedAt: string | null;
  remarks: string | null;
  notes: string | null;
  sortOrder: number;
  photos: SiteVisitMedia[];
  voices: SiteVisitMedia[];
}

/** "Existing": a survey of a system already on site. "New": a new installation (proposed camera locations). */
export type SiteVisitKind = 'Existing' | 'New';

export interface SiteVisit {
  id: string;
  number: string;
  status: SiteVisitStatus;
  visitDate: string;
  customerName: string | null;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  siteAddress: string | null;
  buildingFloor: string | null;
  mapPin: string | null;
  latitude: number | null;
  longitude: number | null;
  notes: SiteVisitNote[];
  engineerName: string | null;
  customerRepName: string | null;
  /** The Note printed on the report, one point per line. */
  reportNote: string;
  /** "Existing" survey of a system on site, or "New" installation. */
  kind: SiteVisitKind;
  engineerSignature: SiteVisitMedia | null;
  customerSignature: SiteVisitMedia | null;
  createdByName: string;
  createdAt: string;
  updatedAt: string | null;
  updatedByName: string | null;
  submittedAt: string | null;
  areas: SiteVisitArea[];
  items: SiteVisitItem[];
  canEdit: boolean;
  canManage: boolean;
}

export interface SiteVisitBrief {
  id: string;
  number: string;
  status: SiteVisitStatus;
  visitDate: string;
  customerName: string | null;
  siteAddress: string | null;
  cameras: number;
  faulty: number;
  photos: number;
  voiceNotes: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string | null;
  submittedAt: string | null;
  /** The first photo taken, for the card. */
  coverPhotoId: string | null;
  /** The cover photo's frame (set with Adjust). */
  coverRotation: number;
  coverZoom: number | null;
  coverX: number | null;
  coverY: number | null;
  floors: number;
  /** Parts of the form ticked, out of 7 — the same ticks as the report screen. */
  partsDone: number;
  /** The office, or the technician on his own draft. */
  canDelete: boolean;
  kind: SiteVisitKind;
}

export type SiteVisitHeader = Pick<SiteVisit,
  'visitDate' | 'customerName' | 'contactPerson' | 'phone' | 'email' | 'siteAddress' | 'buildingFloor' | 'mapPin' |
  'latitude' | 'longitude' | 'notes' | 'engineerName' | 'customerRepName' | 'reportNote'>;

export type SiteVisitItemSave = Partial<Omit<SiteVisitItem, 'id' | 'sortOrder' | 'photos' | 'voices'>>;

/** "Ali Khan <ali@jamago.qa>" (how the server records who did what) to "Ali Khan". */
export function personName(display: string | null | undefined): string {
  if (!display) return '';
  const cut = display.indexOf('<');
  return (cut > 0 ? display.slice(0, cut) : display).trim();
}
