export type UserRole = 'Admin' | 'Staff' | 'Technician' | 'Client';

/**
 * Permission keys, mirroring Jama.Application.Common.Permissions on the API.
 * Used to drive navigation only — every endpoint enforces its own requirement,
 * so hiding a link is never the security boundary.
 */
export const PERMISSIONS = {
  diaView: 'dia.view',
  diaUpload: 'dia.upload',
  diaInspect: 'dia.inspect',
  invoiceView: 'invoice.view',
  contactView: 'contact.view',
  panelsManage: 'panels.manage',
  vipManage: 'vip.manage',
  cameraManage: 'camera.manage',
  /** Seeing what stock costs and the margin on it. Granted to nobody by
   *  default — see Jama.Application.Common.Permissions. */
  cameraCost: 'camera.cost',
  boqManage: 'boq.manage',
  /** Deciding on a quotation somebody else built. Separate from boqManage on
   *  purpose — see Jama.Application.Common.Permissions. */
  boqApprove: 'boq.approve',
  /** Changing a quotation that is already Approved — price, discount, or its
   *  items. Previously the super administrator alone; grantable now — see
   *  Jama.Application.Common.Permissions. */
  boqAmend: 'boq.amend',
  /** Oversight: browse every quotation, whoever built it and whatever its
   *  status — not just their own plus the ones already Approved. Read-only —
   *  see Jama.Application.Common.Permissions. */
  boqViewAll: 'boq.viewAll',
  /** Building and submitting quotations in the Non-MOI & Villa panel only; the MOI quotations stay closed —
   *  see Jama.Application.Common.Permissions. */
  projectBoqManage: 'projectboq.manage',
  /** Changing the Non-MOI & Villa inventory only; the MOI stock stays closed. */
  projectInventoryManage: 'projectinventory.manage',
  /** Drafting and submitting CAD drawings. Its own module, independent of
   *  quotations — see Jama.Application.Common.Permissions. */
  drawingManage: 'drawing.manage',
  /** Deciding on a drawing somebody else drafted. Separate from
   *  drawingManage on the same terms as boqApprove is from boqManage. */
  drawingApprove: 'drawing.approve',
  /** Managing maintenance tickets — assign, resolve, cancel, edit, and see
   *  the company-wide queue. A client or any staff can file one regardless;
   *  this is only for handling them — see Jama.Application.Common.Permissions. */
  maintenanceManage: 'maintenance.manage',
  /** Issuing Non-MOI jobs to technicians. Implied by maintenanceManage, so nobody who could already
   *  issue them loses that — see Jama.Application.Common.Permissions. */
  nonMoiJobManage: 'nonmoijob.manage',
  /** Reading the company mailboxes. Read-only: sending stays with administrators. */
  mailRead: 'mail.read',
  /** Technicians: shows the Non-MOI Jobs section in their portal. */
  nonMoiJobWork: 'nonmoijob.work',
  /** MOI jobs: issue, bill, payments, and the MOI services price list. Separate from Non-MOI. */
  moiJobManage: 'moijob.manage',
  /** Technicians: shows the MOI Jobs section in their portal. */
  moiJobWork: 'moijob.work',
  /** The accountant: receives the cash people collected and checks the online transfers. */
  accountsManage: 'accounts.manage',
  /** The office administrator: every quotation in any status, and its proforma invoice. */
  proformaManage: 'proforma.manage',
  /** Technicians: fill in Site Visit Reports on the phone — their own only, never the PDF. */
  siteVisitWork: 'sitevisit.work',
  /** Office: every Site Visit Report, its photos and voice notes, the PDF, send back and delete. */
  siteVisitManage: 'sitevisit.manage',
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export interface UserSummary {
  id: string;
  /** The job title the person wrote for themselves. */
  designation?: string | null;
  /** 0 when there is no profile picture; changes whenever the picture does. */
  photoVersion?: number;
  /** The person's own contact number. */
  phone?: string | null;
  /** The company mailboxes this person uses; their Mail screen shows those. Admins see every mailbox. */
  mailboxKeys?: string[] | null;
  email: string;
  fullName: string;
  role: UserRole;
  /** Effective permissions, already including everything an Admin holds. */
  permissions: string[];
  /**
   * The seeded root account, per the server's AdminSeed:Email. Only used to hide
   * actions no other admin may take — the API enforces the same rule itself, so
   * this never has to be trusted.
   */
  isSuperAdmin: boolean;
}

export interface LoginResponse {
  accessToken: string;
  expiresAtUtc: string;
  user: UserSummary;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
